# Decisiones de diseño

Registro breve de las decisiones tomadas durante el desarrollo y **por qué**. Sirve también como material para la defensa.

## Arquitectura

| # | Decisión | Por qué |
|---|----------|---------|
| 1 | **Monorepo simple** (`backend/` + `frontend/` + `package.json` raíz con scripts) | Un solo repo para clonar, scripts de conveniencia (`npm run dev` levanta todo). Sin herramientas de monorepo (Nx, Turborepo) para no sumar complejidad. |
| 2 | **Backend en capas: routes → controller → service → model** | Cada capa tiene una sola responsabilidad. Los controllers no tocan Mongoose; la lógica de negocio vive en los services. Agregar una feature es siempre el mismo recorrido. |
| 3 | **Cada módulo declara sus rutas completas** (ej: `'/events/:id/agenda'`) y todos se montan en `/api` | Buscar el texto de una URL lleva directo al archivo. Los middlewares se aplican ruta por ruta (nunca `router.use(authenticate)`), para que un módulo no bloquee rutas de otro. |
| 4 | **Express 4** (no 5) | Es la versión más documentada y estable; los ejemplos de clase y de internet funcionan tal cual. Los errores async se manejan con `asyncHandler`. |
| 5 | **Zod** para validar requests y variables de entorno | Un mismo esquema valida, convierte tipos (fechas, números) y genera mensajes claros por campo. Además da los tipos TypeScript (`z.infer`). |
| 6 | **Validación en dos niveles**: zod (forma de los datos) + service (reglas de negocio) + índices únicos de Mongo (última barrera) | Por ejemplo, la inscripción duplicada se controla en el service (409 con mensaje claro) y además hay un índice único `(user, event)` que la impide aunque lleguen dos requests simultáneas. |
| 7 | **CommonJS + `tsx`** en el backend | `tsx watch` recarga al guardar sin configuración. CommonJS evita tener que escribir extensiones `.js` en los imports (algo confuso para quien recién ve el código). |

## Seguridad

| # | Decisión | Por qué |
|---|----------|---------|
| 8 | **JWT en `localStorage` + header `Authorization: Bearer`** | Frontend y backend se despliegan en **dominios distintos** en Render (`*-web.onrender.com` y `*-api.onrender.com`). Las cookies entre dominios requieren `SameSite=None; Secure` y CORS con credenciales, y algunos navegadores bloquean cookies de terceros. El header Bearer funciona siempre. **Riesgo asumido:** un ataque XSS podría leer el token; se mitiga con React (escapa el HTML por defecto), sin `dangerouslySetInnerHTML`, con `helmet` y con expiración corta del token (`JWT_EXPIRES_IN=1d`). |
| 9 | **El middleware `authenticate` busca al usuario en la base** en cada request | Si un usuario se borra, su token deja de servir inmediatamente. Cuesta una consulta por request, aceptable para este volumen. |
| 10 | **Mismo mensaje para "email inexistente" y "contraseña incorrecta"** | No revelar qué emails están registrados. |
| 11 | **Rate limit** en login/registro (30 cada 15 min por IP) y en `/logs/client` | Mitiga fuerza bruta y evita que alguien llene el disco con logs falsos. |
| 12 | **El email de otro usuario solo se ve si la conexión fue aceptada** | Privacidad: "contactar" requiere que el otro acepte. |

## Reglas de negocio

| # | Decisión | Por qué |
|---|----------|---------|
| 13 | **Los organizadores NO se inscriben a eventos ni usan networking** | Simplifica roles: el organizador gestiona, el participante participa. El backend lo garantiza con `requireRole('participant')`. |
| 14 | **"Borrar" un evento = cancelarlo** (`status: cancelled`) | Borrado lógico: se conserva el historial de inscriptos y no quedan inscripciones "huérfanas". |
| 15 | **Cancelar una inscripción la marca `cancelled`** y al volver a inscribirse se **reactiva el mismo documento** | El índice único `(user, event)` no permite dos documentos; además queda el historial. |
| 16 | **Los borradores (`draft`) solo los ve su organizador** | Un evento no publicado no debe aparecer en el listado ni aceptar inscripciones. |
| 17 | **Conexión rechazada = no se puede volver a enviar** | Evita spam de solicitudes. Las conexiones en cualquier estado se excluyen de las sugerencias. |
| 18 | **Duplicados de conexión en cualquier dirección** se evitan con `pairKey` (ids ordenados) + índice único | `A→B` y `B→A` generan la misma clave. Simple de explicar y garantizado por la base. |
| 19 | **El cupo se controla con "chequeo + reserva + verificación anti-carrera"** | Guardar la inscripción y después verificar que haya quedado entre las primeras N (por fecha y `_id`) garantiza que el cupo nunca se supere con inscripciones simultáneas. No requiere transacciones, que en MongoDB necesitan replica set (Docker y la base en memoria no lo tienen). Lo prueba el smoke test con 6 inscripciones simultáneas a un evento de cupo 2. |
| 20 | **Al editar fechas de un evento**, se rechaza si alguna sesión de la agenda queda afuera; el cupo no puede bajar de los inscriptos actuales | Mantiene los datos consistentes. |

## Errores y logs

| # | Decisión | Por qué |
|---|----------|---------|
| 21 | **Formato único de error** `{ error: { message, code, details? } }` | El frontend siempre sabe dónde está el mensaje. `code` permite reaccionar a casos puntuales (ej: `EVENT_FULL`). |
| 22 | **4xx se loguean como `warn`, 5xx como `error`** | `error-*.log` queda limpio: solo problemas reales del servidor (con stack). Los errores del usuario quedan en `combined-*.log`. |
| 23 | **Archivos de log con fecha en el nombre** (`error-2026-11-12.log`) | Lo genera `winston-daily-rotate-file` para rotar por día y borrar los de más de 14 días. No usamos symlink `error.log` porque en Windows requiere permisos de administrador. |
| 24 | **Ruta `/api/debug/error`** (solo fuera de producción) | Permite provocar un error 500 a propósito en la defensa y mostrar cómo queda en el log. |
| 25 | **El interceptor de axios muestra los errores automáticamente** | Las páginas no repiten código de notificación. Las requests de fondo (polling) se marcan `silent: true`. |
| 26 | **Ante un 401 con sesión iniciada**, el front borra la sesión y recarga en `/login?expired=1` | Recargar la página limpia todo el estado en memoria; es simple y robusto. |

## Datos y archivos

| # | Decisión | Por qué |
|---|----------|---------|
| 27 | **Catálogos (rubros, intereses) como constantes** en `backend/src/constants/catalogs.ts`, expuestos en `GET /api/catalogs` | Son listas fijas; una colección en la base agregaría complejidad sin beneficio. Agregar un valor = editar una línea. |
| 28 | **Storage intercambiable** (`StorageService` con implementación local y S3, elegida por `STORAGE_DRIVER`) | El sistema funciona sin AWS; S3 se activa cambiando variables. En Render el disco es efímero, por eso en producción se recomienda S3. |
| 29 | **Seed idempotente**: si existe `organizador@demo.com` no hace nada; `--reset` borra y recrea | Se puede correr varias veces sin duplicar datos. |
| 30 | **Fechas del seed relativas a "hoy"** (hora local de la máquina que lo corre) | La demo nunca queda con eventos vencidos. |
| 31 | **Fechas del servidor formateadas en `America/Argentina/Buenos_Aires`** (CSV/Excel, mensajes) | El servidor en la nube corre en UTC; sin esto las horas del Excel saldrían corridas 3 horas. |
| 32 | **CSV con BOM UTF-8 y separador `;`** | Excel en español usa `,` como separador decimal y sin BOM rompe las tildes. |
| 33 | **Descargas con axios `responseType: 'blob'`** | Un `<a href>` no envía el token JWT. |
| 34 | **Mensajería con polling cada 10 s** (sin websockets) | Lo pide el enunciado y es mucho más simple de explicar y desplegar en el plan gratuito de Render. |

## Calidad y verificación

| # | Decisión | Por qué |
|---|----------|---------|
| 35 | **Smoke test con MongoDB en memoria** (`npm run smoke`) | Prueba la API de punta a punta sin tocar la base real ni necesitar Atlas. |
| 36 | **`npm run dev:memory`** (plan C) | Levanta todo con una base en memoria y el seed cargado: sirve si no hay internet ni Docker el día de la defensa. |
| 37 | **React 18 + Ant Design 5 + React Router 7** | Versiones estables y compatibles entre sí (AntD 5 con React 19 necesita un parche). React Router 7 corrige vulnerabilidades de la 6 y mantiene la misma API (`BrowserRouter`, `Routes`, `useNavigate`). |
| 38 | **Zod 4** y `overrides` de npm para `uuid` (usado por exceljs) y `minimatch` (usado por ESLint) | Dejar `npm audit` en **0 vulnerabilidades**. Zod 4 aplica los `.default()` incluso dentro de `.partial()`: por eso los defaults van solo en los esquemas de **alta** y no en los de edición (si no, editar un campo pisaría otros). |
| 39 | **Estado "Finalizado" calculado en el frontend** (`utils/eventStatus.ts`) | Un evento publicado cuya fecha ya pasó se **muestra** como finalizado sin necesidad de un proceso programado que actualice la base. El backend ya bloquea inscripciones a eventos terminados por fecha. |
| 40 | **Modo oscuro** con el `darkAlgorithm` de Ant Design + View Transitions API | Ant Design recalcula toda la paleta a partir de unos pocos colores. La animación (círculo que se expande desde el botón) usa una API nativa del navegador; donde no existe, o si el usuario pidió reducir movimiento, el cambio es instantáneo. La preferencia se guarda en `localStorage`, o se usa la del sistema operativo. |
| 41 | **Carga diferida de páginas** (`React.lazy`) y librerías en archivos separados | El código propio pasó de 1,4 MB a ~30 KB más una página por vez. Las librerías quedan en caché del navegador entre deploys. |
