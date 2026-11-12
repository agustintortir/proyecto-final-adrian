# Guía para la defensa

Esta guía es para quien va a **exponer el sistema sin haberlo programado**. Está escrita para alguien que sabe programar lo básico pero nunca vio este código. Leela entera una vez, después usá el índice para repasar.

**Índice**

1. [El sistema en 1 minuto (pitch)](#1-el-sistema-en-1-minuto-pitch)
2. [Arquitectura y flujo de una request](#2-arquitectura-y-flujo-de-una-request)
3. [Modelo de datos y relaciones](#3-modelo-de-datos-y-relaciones)
4. [Tabla de trazabilidad: requisito → código → demo](#4-tabla-de-trazabilidad)
5. [Seguridad: registro, login, JWT, roles y ownership](#5-seguridad)
6. [Manejo de errores y logs](#6-manejo-de-errores-y-logs)
7. [Algoritmo de sugerencias (con ejemplo numérico)](#7-algoritmo-de-sugerencias)
8. [Guion de demo (~10 minutos)](#8-guion-de-demo-10-minutos)
9. [Preguntas probables del profesor](#9-preguntas-probables-del-profesor)
10. [Si te piden una modificación en vivo](#10-si-te-piden-una-modificación-en-vivo)
11. [Glosario](#11-glosario)
12. [Mapa de archivos importantes](#12-mapa-de-archivos-importantes)

---

## 1. El sistema en 1 minuto (pitch)

> "**NetworkingHub** es una plataforma web para eventos de networking empresarial. Tiene dos tipos de usuario: los **organizadores**, que publican charlas, ferias y rondas de negocios con su agenda de sesiones, controlan el cupo y descargan el listado de inscriptos en CSV o Excel; y los **participantes**, que se inscriben, arman su agenda personal y, lo más interesante, reciben **sugerencias de personas con quienes conectar** según su rubro, sus intereses y los eventos a los que van. Pueden enviarse solicitudes de contacto y chatear.
>
> Técnicamente es una aplicación **MERN con TypeScript** en los dos lados: **React con Ant Design** en el frontend, una **API REST en Express** en el backend y **MongoDB** como base. La seguridad es con **JWT y contraseñas hasheadas con bcrypt**, hay **validación con Zod**, **logs en archivos** con winston, imágenes en **AWS S3** o en disco, y está preparada para desplegarse en **Render**."

---

## 2. Arquitectura y flujo de una request

### 2.1 Vista general

```mermaid
flowchart LR
  subgraph Navegador
    FE["Frontend React + Ant Design<br/>(Vite, puerto 5173)"]
    LS[("localStorage<br/>token JWT")]
  end
  subgraph Servidor["Backend Node + Express (puerto 4000)"]
    MW["Middlewares<br/>helmet · cors · json · morgan<br/>authenticate · requireRole · validate"]
    R["Routes"] --> C["Controllers"] --> S["Services<br/>(lógica de negocio)"] --> M["Models<br/>(Mongoose)"]
    EH["errorHandler"]
    LOG[("logs/*.log<br/>winston")]
  end
  DB[("MongoDB<br/>Atlas / local")]
  S3[("AWS S3<br/>o carpeta uploads/")]

  FE -- "HTTP JSON + Authorization: Bearer" --> MW --> R
  FE <--> LS
  M --> DB
  S -- "StorageService" --> S3
  C -. "errores" .-> EH --> LOG
```

**Ideas clave para explicar:**

- **Frontend y backend son dos aplicaciones separadas** que se hablan por HTTP con JSON. El front nunca toca la base.
- El backend está en **capas**: `routes → controller → service → model`.
  - **Route**: define la URL, el método y qué middlewares se aplican (login, rol, validación).
  - **Controller**: traduce HTTP ↔ service. Lee `req`, llama al service, responde con `res.json`. No tiene lógica.
  - **Service**: la **lógica de negocio** (reglas: "no superar el cupo", "solo el dueño edita"). Es el único que usa los modelos.
  - **Model**: el esquema de Mongoose (cómo es un documento en la base).
- Cada entidad tiene su carpeta en `backend/src/modules/<entidad>/` con esos 4 archivos (+ `schemas.ts` de Zod).

### 2.2 Qué pasa cuando un participante toca "Inscribirme" (archivo por archivo)

```mermaid
sequenceDiagram
  actor U as Participante
  participant P as EventDetailPage.tsx
  participant A as api/client.ts (axios)
  participant R as registrations.routes.ts
  participant MW as middlewares (auth, validate)
  participant C as registrations.controller.ts
  participant S as registrations.service.ts
  participant DB as MongoDB

  U->>P: click "Inscribirme"
  P->>A: registrationsApi.register(eventId)
  A->>R: POST /api/events/:id/register + Bearer token
  R->>MW: authenticate → requireRole('participant') → validate(id)
  MW->>C: req.user = { id, role, ... }
  C->>S: registerToEvent(eventId, userId)
  S->>DB: buscar evento, inscripción previa, contar inscriptos
  S->>DB: Registration.create(...)
  S-->>C: inscripción creada
  C-->>A: 201 Created (JSON)
  A-->>P: OK → mensaje "¡Te inscribiste!" y recarga el detalle
```

Paso a paso:

1. **`frontend/src/pages/EventDetailPage.tsx`** → la función `handleRegister` llama a `registrationsApi.register(event._id)`.
2. **`frontend/src/api/registrations.ts`** → hace `api.post('/events/:id/register')`.
3. **`frontend/src/api/client.ts`** → el **interceptor de request** agrega el header `Authorization: Bearer <token>` (lo lee de `localStorage`).
4. **`backend/src/app.ts`** → la request pasa por `helmet` (cabeceras de seguridad), `cors` (permite el origen del front), `express.json` (parsea el body) y `morgan` (escribe la línea en el log).
5. **`backend/src/routes.ts`** → monta todos los módulos bajo `/api`.
6. **`backend/src/modules/registrations/registrations.routes.ts`** → la ruta `POST /events/:id/register` aplica:
   - `authenticate` (**`middlewares/auth.ts`**) → verifica el JWT y deja el usuario en `req.user`. Si no hay token → **401**.
   - `requireRole('participant')` → si es organizador → **403**.
   - `validate({ params: idParamsSchema })` (**`middlewares/validate.ts`**) → si el id no es válido → **400**.
7. **`registrations.controller.ts`** → `register` llama al service con el id del evento y del usuario.
8. **`registrations.service.ts`** → `registerToEvent` aplica las reglas: el evento existe (404), no está cancelado ni terminado (409), no estoy inscripto (409 `ALREADY_REGISTERED`), hay cupo (409 `EVENT_FULL`). Si todo bien, crea el documento `Registration`.
9. El controller responde **201** con la inscripción.
10. Si algo falla, el service hace `throw conflict('No quedan cupos...')` → `asyncHandler` lo pasa a **`middlewares/errorHandler.ts`** → responde `{ error: { message, code } }` y lo loguea → en el front, el **interceptor de respuesta** muestra la notificación roja con ese mensaje.

---

## 3. Modelo de datos y relaciones

### 3.1 Diagrama

```mermaid
erDiagram
  USER ||--o{ EVENT : "organiza"
  EVENT ||--o{ AGENDA_ITEM : "tiene sesiones"
  USER ||--o{ REGISTRATION : "se inscribe"
  EVENT ||--o{ REGISTRATION : "recibe inscripciones"
  USER ||--o{ CONNECTION : "envía (requester)"
  USER ||--o{ CONNECTION : "recibe (recipient)"
  EVENT |o--o{ CONNECTION : "se conocieron en"
  CONNECTION ||--o{ MESSAGE : "contiene"
  USER ||--o{ MESSAGE : "escribe (sender)"

  USER {
    ObjectId _id
    string name
    string email "único"
    string passwordHash "nunca se devuelve"
    string role "organizer | participant"
    string company
    string position
    string industry "rubro"
    string[] interests
    string avatarUrl
  }
  EVENT {
    ObjectId _id
    string title
    string type "talk | fair | business_round"
    date startDate
    date endDate
    number capacity
    string status "draft | published | cancelled | finished"
    ObjectId organizer "ref User"
    string[] tags
    string coverImageUrl
  }
  AGENDA_ITEM {
    ObjectId _id
    ObjectId event "ref Event"
    string title
    string speaker
    string room
    date startTime
    date endTime
  }
  REGISTRATION {
    ObjectId _id
    ObjectId user "ref User"
    ObjectId event "ref Event"
    string status "confirmed | cancelled"
    date registeredAt
  }
  CONNECTION {
    ObjectId _id
    ObjectId requester "ref User"
    ObjectId recipient "ref User"
    string status "pending | accepted | rejected"
    string message
    ObjectId event "ref Event (opcional)"
    string pairKey "único"
  }
  MESSAGE {
    ObjectId _id
    ObjectId connection "ref Connection"
    ObjectId sender "ref User"
    string content
    date readAt
  }
```

Son **6 entidades** (el enunciado pide mínimo 4). Los modelos están en `backend/src/models/`.

### 3.2 Cada relación y por qué se modeló así

| Relación | Tipo | Cómo se guarda | Por qué |
|----------|------|----------------|---------|
| **Event → User** (organizador) | N a 1 | `Event.organizer` guarda el `_id` del usuario (`ref: 'User'`) | Un organizador tiene muchos eventos. Con `populate('organizer')` traemos su nombre y empresa. |
| **AgendaItem → Event** | N a 1 (un evento, muchas sesiones) | `AgendaItem.event` | Las sesiones se editan una por una (alta/edición/baja) y se consultan ordenadas por hora; como colección aparte es simple validar cada una y no hay que reescribir todo el evento. |
| **Registration** (User ↔ Event) | **N a N** | Colección intermedia con `user` y `event` + índice único `(user, event)` | Es el clásico "tabla intermedia". Ver abajo. |
| **Connection** (User ↔ User) | N a N entre usuarios | `requester`, `recipient`, `status`, `pairKey` único | Una solicitud tiene estado propio (pendiente/aceptada/rechazada), mensaje y evento: necesita su propio documento. |
| **Message → Connection** | N a 1 | `Message.connection` y `Message.sender` | Los mensajes pertenecen a una conversación. Solo existen si la conexión fue aceptada. |

**¿Por qué Registration es una colección aparte y no un array `attendees` dentro de Event?**

1. **La inscripción tiene datos propios**: estado (confirmada/cancelada) y fecha. En un array de ids no hay dónde ponerlos.
2. **Se consulta desde los dos lados**: "inscriptos de un evento" (organizador) y "mis eventos" (participante). Con colección aparte, ambas consultas usan índices. Con un array, "mis eventos" obliga a recorrer todos los eventos.
3. **El índice único `(user, event)` garantiza en la base que no haya duplicados**, incluso si llegan dos clicks al mismo tiempo.
4. **Crecimiento**: un evento con 5.000 inscriptos haría un documento gigante (MongoDB tiene un límite de 16 MB por documento).
5. Es el equivalente directo de una tabla intermedia en SQL: fácil de explicar.

**¿Qué es `pairKey`?** Es un texto con los dos ids **ordenados** (`"idMenor_idMayor"`). Así `A→B` y `B→A` generan la misma clave, y un índice único impide solicitudes duplicadas "en cualquier dirección" (`models/Connection.ts`, función `buildPairKey`).

**¿Qué es `populate`?** Mongo no tiene JOIN. `populate('organizer', 'name company')` hace una segunda consulta y **reemplaza el id por el documento** del usuario con esos campos. Lo usamos en eventos (organizador), inscripciones (usuario/evento) y conexiones (los dos usuarios).

---

## 4. Tabla de trazabilidad

### 4.1 Condiciones obligatorias del enunciado

| Requisito | Dónde está implementado | Cómo mostrarlo en la demo |
|-----------|------------------------|---------------------------|
| **MongoDB** | `backend/src/config/db.ts`, `backend/src/models/` | Atlas → Browse Collections, o `GET /api/health` → `db: connected` |
| **Express.js** | `backend/src/app.ts`, `backend/src/routes.ts`, `backend/src/modules/*/*.routes.ts` | Mostrar `app.ts` (orden de middlewares) |
| **React.js** | `frontend/src/` (`App.tsx`, `pages/`) | La aplicación misma |
| **Node.js** | `backend/src/index.ts` | Terminal con `npm run dev` |
| **TypeScript (front y back)** | `backend/tsconfig.json`, `frontend/tsconfig.json` (`"strict": true`), todos los `.ts/.tsx` | `npm run build` compila ambos sin errores |
| **Ant Design** | Todas las páginas; `frontend/src/App.tsx` (`ConfigProvider` con locale `es_ES`) | Tablas, formularios, Timeline, notificaciones |
| **Seguridad con JWT** | `backend/src/modules/auth/auth.service.ts` (firma/verifica), `backend/src/middlewares/auth.ts`, `frontend/src/api/client.ts` (header), `frontend/src/utils/storage.ts` (localStorage) | DevTools → Application → Local Storage → `nh_token`; pegarlo en jwt.io |
| **Mínimo 2 roles que se loguean** | `backend/src/constants/catalogs.ts` (`USER_ROLES`), `requireRole` en `middlewares/auth.ts`, `frontend/src/routes/RoleRoute.tsx`, menú en `layouts/MainLayout.tsx` | Loguearse con organizador y participante: menús distintos. Participante entrando a `/organizer/dashboard` → 403 |
| **Migración inicial (seed)** | `backend/src/seed/seedDatabase.ts`, `backend/src/seed/seed.ts` | `npm run seed:reset` y ver la tabla de credenciales |
| **Relaciones entre entidades** | `backend/src/models/*.ts` (`ref:`), `populate` en los services | Diagrama ER (sección 3) + detalle de evento mostrando organizador |
| **Logueo de errores en archivos** | `backend/src/utils/logger.ts`, `backend/src/middlewares/errorHandler.ts`, `backend/src/middlewares/httpLogger.ts`, `backend/logs/` | Abrir `/api/debug/error` y mostrar `backend/logs/error-<fecha>.log` |
| **Variables de entorno (front y back)** | `backend/.env.example`, `backend/src/config/env.ts` (validación con zod), `frontend/.env.example`, `frontend/src/config/env.ts` | Renombrar `.env` y arrancar: mensaje "Falta MONGODB_URI..." |
| **Mínimo 5 páginas con ruteo** | `frontend/src/routes/AppRoutes.tsx` (13 rutas) y `frontend/src/pages/` | Navegar por el menú |
| **Mínimo 4 entidades** | `backend/src/models/` (User, Event, AgendaItem, Registration, Connection, Message) | Diagrama ER |
| **(Opcional) Bucket S3** | `backend/src/services/storage/S3StorageService.ts`, elegido en `services/storage/index.ts` por `STORAGE_DRIVER` | Subir avatar con `STORAGE_DRIVER=s3` y mostrar la URL de S3 |
| **(Opcional) Deploy en Render** | `render.yaml`, `docs/GUIA_INSTALACION.md` §10 | Abrir la URL de Render |
| **README con descripción y cómo levantarlo** | `README.md` | Mostrar el repo en GitHub |
| **Manejo de errores robusto** | Back: `utils/AppError.ts`, `utils/asyncHandler.ts`, `middlewares/errorHandler.ts`. Front: `api/client.ts` (interceptor), `components/ErrorBoundary.tsx`, validación en formularios | Inscribirse dos veces (no se puede: el botón cambia; probar con evento lleno), login con contraseña mala, formulario vacío |

### 4.2 Funcionalidades del sistema

| Funcionalidad | Backend | Frontend | Demo |
|---------------|---------|----------|------|
| Registro y login con roles | `modules/auth/` | `pages/LoginPage.tsx`, `pages/RegisterPage.tsx`, `context/AuthContext.tsx` | Registrar una cuenta nueva eligiendo rol |
| Organizador crea eventos con agenda y descripción | `modules/events/`, `modules/agenda/` | `pages/organizer/EventFormPage.tsx`, `components/AgendaEditor.tsx` | Crear evento → agregar sesión → subir portada |
| Participante se inscribe | `modules/registrations/` (`registerToEvent`) | `pages/EventDetailPage.tsx` | Botón "Inscribirme" |
| Ver la agenda de charlas | `GET /events/:id/agenda`, `GET /registrations/me` | `components/AgendaTimeline.tsx`, `pages/participant/MyEventsPage.tsx` | Detalle de evento y "Mis eventos → Mi agenda" |
| Contactar a otros participantes | `modules/connections/`, `modules/messages/` | `pages/participant/ConnectionsPage.tsx`, `pages/participant/MessagesPage.tsx` | Aceptar solicitud y chatear |
| Sugerencias por intereses o rubro | `modules/networking/networking.service.ts` | `pages/participant/NetworkingPage.tsx` | "Networking": Nicolás Díaz con puntaje 9 |
| Descargar listado de inscriptos | `registrations.service.ts` (`exportEventRegistrations`), `utils/exporters.ts` | `pages/organizer/EventRegistrationsPage.tsx`, `utils/download.ts` | Descargar CSV y Excel y abrirlos |

---

## 5. Seguridad

### 5.1 Registro (bcrypt)

`backend/src/modules/auth/auth.service.ts → register`:

1. Zod valida los datos (email válido, contraseña ≥ 8 caracteres, rol permitido).
2. Se verifica que el email no exista (409).
3. La contraseña se transforma con `bcrypt.hash(password, 10)`. **Nunca se guarda la contraseña**, solo el *hash*. bcrypt agrega una *sal* aleatoria, así dos usuarios con la misma contraseña tienen hashes distintos, y es lento a propósito para dificultar ataques de fuerza bruta.
4. El campo `passwordHash` tiene `select: false` en el modelo (no se trae en las consultas) y además se borra en `toJSON` (no sale nunca en una respuesta).

### 5.2 Login y JWT

`login`: busca el usuario por email, compara con `bcrypt.compare(password, hash)`. Si coincide, **firma un JWT**:

```json
{ "sub": "<id del usuario>", "role": "participant", "iat": 1731430000, "exp": 1731516400 }
```

- `sub` = id del usuario, `role` = rol, `iat` = cuándo se emitió, `exp` = cuándo vence (según `JWT_EXPIRES_IN`, por defecto 1 día).
- Está **firmado** con `JWT_SECRET` (algoritmo HS256): cualquiera puede **leer** el contenido (no está encriptado, por eso no ponemos datos sensibles), pero nadie puede **modificarlo** sin la clave, porque la firma dejaría de coincidir.

**Dónde se guarda y cómo viaja:** el front lo guarda en `localStorage` (`frontend/src/utils/storage.ts`) y el interceptor de axios lo agrega en cada request como `Authorization: Bearer <token>` (`frontend/src/api/client.ts`).

**¿Por qué localStorage y no cookie?** Ver la pregunta 6 de la sección 9 y `DECISIONES.md` #8.

### 5.3 Middlewares de autenticación y autorización

- **Autenticación** (¿quién sos?) → `authenticate` en `backend/src/middlewares/auth.ts`: lee el header, verifica firma y vencimiento con `jwt.verify`, busca al usuario en la base y lo deja en `req.user`. Sin token o token inválido → **401**.
- **Autorización por rol** (¿qué podés hacer?) → `requireRole('organizer')`: si el rol no coincide → **403**.
- **Ownership** (¿es tuyo?) → en los services: `findOwnedEvent(eventId, organizerId)` en `events.service.ts` verifica que `event.organizer === usuario logueado`; si no → **403** "Solo el organizador que creó el evento puede gestionarlo". Se usa para editar, cancelar, subir portada, agenda e inscriptos.
- Otros chequeos de pertenencia: solo el **destinatario** acepta/rechaza una conexión; solo los **miembros** de una conexión aceptada leen y envían mensajes (`findAcceptedConnectionForUser`).

**En el frontend**, `ProtectedRoute` y `RoleRoute` ocultan páginas, pero **eso es solo comodidad visual**: la seguridad real está en el backend (si alguien llama a la API a mano, igual recibe 401/403).

### 5.4 Otras medidas

- `helmet`: cabeceras HTTP de seguridad.
- `cors`: solo acepta requests del origen configurado en `CORS_ORIGIN`.
- `express-rate-limit`: máximo 30 intentos de login/registro cada 15 minutos por IP.
- Validación de todo lo que entra con Zod; los ids se validan antes de consultar la base.
- Archivos: solo JPG/PNG/WEBP de hasta 2 MB (`middlewares/upload.ts`).
- Secretos solo en `.env` (está en `.gitignore`).

---

## 6. Manejo de errores y logs

### 6.1 Backend

1. **`utils/AppError.ts`**: clase de error con `statusCode` y `code`. Helpers `badRequest` (400), `unauthorized` (401), `forbidden` (403), `notFound` (404), `conflict` (409). Los services hacen `throw conflict('Ya estás inscripto en este evento', 'ALREADY_REGISTERED')`.
2. **`utils/asyncHandler.ts`**: envuelve cada controller async; si la promesa falla, llama a `next(error)`. Así no hay `try/catch` repetidos.
3. **`middlewares/errorHandler.ts`**: el último middleware. Traduce cualquier error a una respuesta clara:
   - `ZodError` → 400 con detalle por campo.
   - `ValidationError` / `CastError` de Mongoose → 400.
   - Clave duplicada de Mongo (código 11000) → 409 con mensaje amigable.
   - JWT vencido/inválido → 401.
   - Archivo muy grande → 400.
   - Cualquier otro → **500 "Ocurrió un error inesperado"** (sin stack al cliente en producción).
   - Siempre con la forma `{ "error": { "message", "code", "details"? } }`.
4. **Logs con winston (`utils/logger.ts`)** en `backend/logs/`:
   - `error-AAAA-MM-DD.log`: solo errores (500 del servidor y errores del navegador) **con stack, método, URL y userId**.
   - `combined-AAAA-MM-DD.log`: todo (cada request HTTP vía morgan, avisos 4xx, info de arranque).
   - Formato JSON con `timestamp`. Rotación diaria, se guardan 14 días.
5. **`process.on('unhandledRejection' | 'uncaughtException')`** en `index.ts`: se loguea el error y el proceso termina de forma controlada.
6. **Variables de entorno validadas al arrancar** (`config/env.ts`): si falta `MONGODB_URI` o `JWT_SECRET`, muestra qué falta y cómo solucionarlo.

### 6.2 Frontend

- **Interceptor de axios** (`api/client.ts`): muestra una notificación con el mensaje del backend; si la API no responde, "No se pudo conectar con el servidor"; ante un **401 con sesión** borra el token y redirige a `/login?expired=1` ("Tu sesión expiró").
- **`components/ErrorBoundary.tsx`**: si un componente explota al renderizar, muestra "Algo salió mal" en vez de una pantalla en blanco y **reporta el error a `POST /api/logs/client`**, que lo escribe en el `error-*.log` del backend. `main.tsx` también reporta errores globales (`window.onerror`).
- **Formularios** con validación en el cliente (requeridos, email, largo de contraseña, fechas coherentes, imagen ≤ 2 MB) **además** de la del servidor.
- Estados de **carga** (`Skeleton`, `Spin`) y **vacíos** (`Empty`) en todas las listas.

### 6.3 Cómo mostrarlo en vivo

1. Abrir en el navegador `http://localhost:4000/api/debug/error` → respuesta JSON 500.
2. Abrir `backend/logs/error-<fecha de hoy>.log` (en VS Code) → la última línea tiene el mensaje, el `stack`, `method: GET`, `url: /api/debug/error`.
3. Mostrar también un error "de usuario": login con contraseña incorrecta → notificación roja → en `combined-<fecha>.log` aparece `401 INVALID_CREDENTIALS`.
4. (Extra) Inscribirse con cuenta nueva a un evento lleno → notificación "No quedan cupos disponibles".

---

## 7. Algoritmo de sugerencias

Archivo: `backend/src/modules/networking/networking.service.ts`.

```
puntaje = 3 × (mismo rubro ? 1 : 0)  +  2 × (intereses en común)  +  1 × (eventos en común)
```

Pasos:

1. Busco mis datos (rubro e intereses) y los eventos a los que estoy inscripto.
2. **Excluyo** a mí mismo y a todas las personas con las que ya tengo una conexión (pendiente, aceptada o rechazada).
3. Los candidatos son los demás **participantes** (si se pasa `?eventId=`, solo los inscriptos de ese evento).
4. Para cada candidato calculo: ¿mismo rubro?, intereses en común (intersección de listas), eventos en común (inscripciones a mis mismos eventos, con **una sola consulta** para todos).
5. Descarto puntaje 0, ordeno de mayor a menor y devuelvo los primeros N **con el motivo en texto**.

Los pesos están en la constante `SCORE_WEIGHTS` (fácil de cambiar si lo piden).

### Ejemplo numérico (datos del seed)

**Lucía Fernández** (`participante@demo.com`): rubro **Tecnología**; intereses **IA, Startups, Innovación, Ciberseguridad**; inscripta en **Expo Pyme 2026, IA aplicada a los negocios, Fintech Day, Encuentro de Sustentabilidad**.

**Nicolás Díaz**: rubro **Tecnología**; intereses **Ciberseguridad, IA, Liderazgo**; inscripto en **IA aplicada a los negocios, Fintech Day**.

| Criterio | Cálculo | Puntos |
|----------|---------|--------|
| Mismo rubro (Tecnología) | 3 × 1 | 3 |
| Intereses en común: IA, Ciberseguridad | 2 × 2 | 4 |
| Eventos en común: IA aplicada…, Fintech Day | 1 × 2 | 2 |
| **Total** | | **9** |

Comparación: **Camila Torres** (Marketing; interés en común: Startups; eventos en común: Expo Pyme e IA aplicada) = 0 + 2 + 2 = **4**.

Juan Pérez también es de Tecnología, pero **no aparece** porque ya es contacto de Lucía (regla de exclusión). Esto es bueno mencionarlo.

**¿Cómo escalaría?** Hoy se calcula en memoria en cada request (perfecto para cientos de usuarios). Para miles: precalcular sugerencias periódicamente, o hacer el cálculo con un *aggregation pipeline* de MongoDB, y cachear resultados.

---

## 8. Guion de demo (~10 minutos)

Antes: `npm run seed:reset`, `npm run dev`, navegador en `http://localhost:5173/login`, VS Code abierto, `backend/logs` a mano.

| Min | Qué hacer | Qué decir |
|-----|-----------|-----------|
| 0:00 | Mostrar la pantalla de login | Pitch (sección 1). "Hay dos roles; usamos cuentas de demo que crea el seed." |
| 1:00 | Click en el botón **Organizador** (completa los datos) → Ingresar | "El backend verifica la contraseña con bcrypt y devuelve un JWT, que guardamos en localStorage." (Opcional: DevTools → Application → `nh_token`.) |
| 1:30 | **Mi panel**: estadísticas y tabla | "Estos son los eventos de este organizador con sus inscriptos, calculados con un aggregate en Mongo." |
| 2:00 | **Crear evento**: título "Demo en vivo", tipo Charla, fechas mañana 10 a 12, cupo **2** → Crear | "Se valida en el cliente y en el servidor con Zod. Por ejemplo, si el fin es antes del inicio, no deja." |
| 3:00 | En la edición: **Agregar sesión** dentro del horario → guardar. Intentar una sesión fuera del horario | "La regla de negocio está en el service: la sesión tiene que caer dentro del evento." Notificación de error. |
| 3:45 | **Subir portada** (una imagen JPG) | "Multer recibe el archivo y el StorageService lo guarda en disco local o en S3 según una variable de entorno." |
| 4:15 | Volver al panel → ícono de inscriptos de **Expo Pyme 2026** → **Descargar CSV** y **Descargar Excel** → abrir el Excel | "El CSV tiene BOM y punto y coma para que Excel en español lo abra bien. La descarga se hace con axios porque necesita el token." |
| 5:00 | Cerrar sesión → login **Participante** | "Mismo login, otro rol: el menú cambia." Mostrar badge de mensajes. |
| 5:30 | Entrar a `/organizer/dashboard` escribiendo la URL | "El front muestra 403, pero lo importante es que la API también lo rechaza." |
| 6:00 | **Eventos** → filtros (tipo, búsqueda) → abrir "Demo en vivo" → **Inscribirme** | "Se valida que no esté inscripto, que haya cupo y que el evento esté publicado." |
| 6:45 | **Mis eventos** → pestaña "Mi agenda" | "Agenda consolidada de todos mis eventos, ordenada por hora." |
| 7:15 | **Networking** → sugerencia de **Nicolás Díaz (9)** → explicar los motivos → **Conectar** con mensaje | Explicar la fórmula (sección 7). |
| 8:15 | **Contactos** → Recibidas → **Aceptar** a Martina | "Solo el destinatario puede aceptar; hay un índice único para no duplicar solicitudes en ninguna dirección." |
| 8:45 | **Mensajes** → Juan Pérez (mensaje sin leer) → responder | "Polling cada 10 segundos, sin websockets. Al abrir la conversación se marcan como leídos." |
| 9:15 | Abrir `http://localhost:4000/api/debug/error` → mostrar `backend/logs/error-<fecha>.log` | "Todos los errores van a archivos con stack, URL y usuario. Los del navegador también." |
| 9:45 | Cierre | "Backend en capas, validación en dos niveles, seguridad con JWT y roles, logs, seed, S3 opcional y deploy en Render. ¿Preguntas?" |

**Si algo falla en vivo:** mantener la calma, mostrar la notificación de error ("esto es justamente el manejo de errores") y abrir el log.

---

## 9. Preguntas probables del profesor

**1. ¿Por qué MongoDB y no una base SQL?**
Los datos son documentos con campos variables (perfiles con listas de intereses, tags, agenda), y el stack MERN es el pedido por la materia. Mongoose nos da esquemas y validación igual que en SQL. Donde necesitábamos integridad (no duplicar inscripciones/conexiones) usamos **índices únicos**. Si el sistema necesitara transacciones complejas entre muchas tablas (ej. pagos), SQL sería una gran opción.

**2. ¿Qué es un ODM y qué hace Mongoose?**
Object Document Mapper: traduce entre objetos de JavaScript y documentos de MongoDB. Define esquemas (tipos, requeridos, enums, defaults), valida antes de guardar, permite middlewares (`pre('validate')`) y relaciones con `ref` + `populate`.

**3. ¿Qué es populate?**
Mongo no tiene JOIN. `populate` toma un campo que guarda un `ObjectId` y lo reemplaza por el documento referenciado (con una consulta extra). Ej.: `Event.find().populate('organizer', 'name company')`.

**4. ¿Qué es un JWT y qué contiene?**
JSON Web Token: un texto en tres partes (encabezado, contenido, firma) separadas por puntos. El contenido tiene `sub` (id del usuario), `role`, `iat` y `exp`. Está firmado con `JWT_SECRET`: se puede leer pero no modificar. El servidor no guarda sesiones: valida la firma en cada request (autenticación *stateless*).

**5. ¿Dónde se guarda el token y cómo viaja?**
En `localStorage` del navegador. Viaja en cada request en el header `Authorization: Bearer <token>`, que lo agrega el interceptor de axios.

**6. ¿Qué riesgos tiene localStorage frente a una cookie httpOnly?**
`localStorage` es accesible desde JavaScript: si hubiera una vulnerabilidad **XSS**, un script malicioso podría robar el token. Una cookie `httpOnly` no es accesible desde JS, pero se envía sola en cada request y entonces hay que protegerse de **CSRF**; además, con front y back en dominios distintos (Render) requiere `SameSite=None; Secure` y CORS con credenciales. Elegimos localStorage por simplicidad y compatibilidad, y mitigamos XSS: React escapa el contenido, no usamos `dangerouslySetInnerHTML`, `helmet`, y el token expira en 1 día.

**7. ¿Qué pasa si el token expira?**
`jwt.verify` lanza `TokenExpiredError` → el errorHandler responde 401 `TOKEN_EXPIRED` → el interceptor del front borra la sesión y redirige a `/login?expired=1` con el aviso "Tu sesión expiró". El usuario vuelve a loguearse.

**8. ¿Diferencia entre autenticación y autorización?**
Autenticación = verificar **quién sos** (login, JWT válido → 401 si falla). Autorización = verificar **qué podés hacer** (rol con `requireRole`, dueño del recurso con ownership → 403 si falla).

**9. ¿Qué es un middleware?**
Una función `(req, res, next)` que se ejecuta en el camino de la request antes del controller. Puede modificar `req` (ej. `authenticate` agrega `req.user`), cortar la cadena respondiendo (ej. 401) o pasar al siguiente con `next()`. El de errores tiene 4 parámetros `(err, req, res, next)`.

**10. ¿Cómo evitan inscripciones duplicadas?**
En dos niveles: el service busca si ya existe una inscripción confirmada y responde 409 con mensaje claro; y el modelo tiene un **índice único `(user, event)`**, así aunque lleguen dos requests simultáneas, la base rechaza la segunda (error 11000 → 409).

**11. ¿Cómo controlan el cupo? ¿Hay condición de carrera?**
Sí, la contemplamos. Si dos personas tocan "Inscribirme" al mismo tiempo por el último lugar, las dos podrían pasar el control "¿hay cupo?". Por eso `registerToEvent` (en `registrations.service.ts`) trabaja en 3 pasos:
1. **Chequeo rápido**: si ya está lleno, responde 409 `EVENT_FULL` sin tocar nada.
2. **Reserva**: guarda la inscripción.
3. **Verificación anti-carrera**: cuenta cuántas inscripciones confirmadas llegaron **antes** que la suya (por fecha y, si empatan, por `_id`). Si ya hay `capacity` antes, deshace la suya y responde 409.

Como todas las requests simultáneas ven el mismo orden, quedan exactamente las primeras N. El smoke test lo comprueba: lanza **6 inscripciones simultáneas a un evento con cupo 2** y verifica que entren exactamente 2 (sin este paso entraban las 6). Alternativas: una **transacción** de MongoDB (necesita replica set) o un contador atómico con `$inc` y condición.

**12. ¿Cómo se valida la información?**
Tres capas: (1) el **formulario** de AntD (respuesta inmediata al usuario), (2) **Zod** en el middleware `validate` (forma y tipos de los datos; responde 400 con detalle por campo), (3) **reglas de negocio** en los services (cupo, fechas dentro del evento, ownership) y validaciones del esquema de Mongoose. Nunca se confía solo en el cliente.

**13. ¿Por qué separar controller y service?**
El controller solo sabe de HTTP; el service solo sabe de negocio. El service se puede reutilizar (ej. `findOwnedEvent` lo usan eventos, agenda e inscripciones) y probar sin HTTP, y es más fácil encontrar dónde cambiar algo.

**14. ¿Cómo se manejan los errores?**
Ver sección 6: `AppError` + `asyncHandler` + `errorHandler` global → respuesta JSON uniforme + log en archivo; en el front, interceptor + ErrorBoundary.

**15. ¿Para qué sirven las variables de entorno?**
Para separar la **configuración** (y los **secretos**) del código: la misma app corre en local o en Render cambiando el `.env`. No se suben a Git. En el backend se validan al arrancar; en el front, Vite solo expone las que empiezan con `VITE_` y las incrusta al compilar (por eso nunca se ponen secretos en el front).

**16. ¿Qué es CORS y por qué lo configuraron?**
Es una protección del navegador: una página de un origen (`localhost:5173`) no puede leer respuestas de otro origen (`localhost:4000`) salvo que el servidor lo autorice con cabeceras `Access-Control-Allow-Origin`. Lo configuramos con el paquete `cors` y la variable `CORS_ORIGIN`.

**17. ¿Qué es el seed y por qué es idempotente?**
Es la migración inicial: carga datos de demo para que el sistema funcione apenas se instala. Idempotente = se puede correr varias veces con el mismo resultado: si ya existe la cuenta de demo no hace nada; con `--reset` borra y recrea. Las fechas son relativas a "hoy" para que los eventos no venzan.

**18. ¿Cómo funciona la subida de imágenes y S3?**
Multer recibe el archivo en memoria y valida tipo y tamaño. El `StorageService` lo guarda: `LocalStorageService` lo escribe en `backend/uploads` y Express lo sirve en `/uploads`; `S3StorageService` lo sube a un bucket con `PutObjectCommand`. Se elige con `STORAGE_DRIVER`. En la base solo se guarda la **URL**.

**19. ¿Cómo escalarían el sistema?**
El backend no guarda estado (JWT stateless), así que se pueden levantar varias instancias detrás de un balanceador. Imágenes en S3 (no en disco). Índices en Mongo (ya hay en las consultas frecuentes), paginación (ya está), caché de sugerencias, websockets para el chat en lugar de polling, y un servicio de logs centralizado.

**20. ¿Por qué polling y no websockets en los mensajes?**
Es más simple, funciona con cualquier hosting gratuito y alcanza para el volumen de un TP (una request cada 10 segundos). Con muchos usuarios convendría Socket.IO.

**21. ¿Qué hace `asyncHandler`?**
Express 4 no atrapa errores de funciones `async`. `asyncHandler(fn)` devuelve una función que ejecuta `fn` y, si la promesa se rechaza, llama a `next(error)` para que llegue al errorHandler.

**22. ¿Por qué TypeScript?**
Detecta errores antes de ejecutar (ej. pasar un string donde va un número, propiedades mal escritas), da autocompletado y documenta la forma de los datos (`types/index.ts` en el front, interfaces de los modelos en el back). Configurado en modo `strict`.

**23. ¿Qué pasa si se cae la base de datos?**
`/api/health` responde 503 `db: disconnected`, las requests fallan con 500 "Ocurrió un error inesperado" y queda registrado en `error-*.log`. Al arrancar sin base, el servidor muestra pistas (IP no autorizada, contraseña, red).

---

## 10. Si te piden una modificación en vivo

### 10.1 Receta general (de abajo hacia arriba)

Para agregar un **campo** o una **funcionalidad** de punta a punta, recorré siempre estas capas:

| # | Capa | Archivo | Qué hacer |
|---|------|---------|-----------|
| 1 | Modelo | `backend/src/models/<Entidad>.ts` | Agregar el campo a la `interface` y al `Schema` |
| 2 | Validación | `backend/src/modules/<modulo>/<modulo>.schemas.ts` | Agregar el campo al esquema Zod |
| 3 | Service | `backend/src/modules/<modulo>/<modulo>.service.ts` | Agregar la regla de negocio |
| 4 | Controller | `.../<modulo>.controller.ts` | Solo si es un endpoint nuevo: leer `req`, llamar al service, responder |
| 5 | Ruta | `.../<modulo>.routes.ts` | Solo si es un endpoint nuevo: método + URL + middlewares |
| 6 | Tipos front | `frontend/src/types/index.ts` | Agregar el campo a la interface |
| 7 | API front | `frontend/src/api/<recurso>.ts` | Agregar la función que llama al endpoint / el campo al payload |
| 8 | Página | `frontend/src/pages/...` | Agregar el `Form.Item` o el componente visual |

Después: guardar (backend y frontend se recargan solos con `npm run dev`), probar, y si hay dudas con los tipos correr `npm run build`.

> Tip: buscá con `Ctrl + Shift + F` en VS Code un campo parecido que ya exista (ej. `capacity`) y copiá cómo está hecho en cada capa.

### 10.2 Ejemplo resuelto 1: "cantidad máxima de inscriptos por empresa"

**Pedido:** que el organizador pueda limitar cuántas personas de una misma empresa se inscriben (0 = sin límite).

**1. Modelo** — `backend/src/models/Event.ts`

```ts
// en la interface IEvent:
maxPerCompany: number;

// en el eventSchema:
maxPerCompany: { type: Number, default: 0, min: 0 }, // 0 = sin límite
```

**2. Validación** — `backend/src/modules/events/events.schemas.ts`. Dentro de `eventFields` (sin valor por defecto):

```ts
maxPerCompany: z.coerce.number().int().min(0, 'No puede ser negativo'),
```

y en `createEventSchema`, junto a los otros defaults (`isOnline`, `tags`):

```ts
maxPerCompany: eventFields.maxPerCompany.default(0),
```

(Como `createEventSchema` y `updateEventSchema` usan `eventFields`, crear y editar ya lo aceptan.)

> ⚠️ **Importante:** el `.default()` va **solo** en `createEventSchema`. En zod 4, un default dentro de `eventFields` se aplicaría también al editar, y pisaría el valor guardado cada vez que se edita otro campo. Por eso está explicado en el comentario de ese archivo.

**3. Regla de negocio** — `backend/src/modules/registrations/registrations.service.ts`, en `registerToEvent`, después del paso **1) Chequeo rápido** y **antes** del paso **2) "Reservamos" el lugar**:

```ts
// Límite de inscriptos por empresa
if (event.maxPerCompany > 0) {
  const me = await User.findById(userId).select('company').lean();
  if (me?.company) {
    const colleagues = await User.find({ company: me.company }).select('_id').lean();
    const sameCompany = await Registration.countDocuments({
      event: event._id,
      status: 'confirmed',
      user: { $in: colleagues.map((u) => u._id) },
    });
    if (sameCompany >= event.maxPerCompany) {
      throw conflict(
        `Ya se inscribieron ${sameCompany} personas de ${me.company} (máximo por empresa: ${event.maxPerCompany})`,
        'COMPANY_LIMIT_REACHED',
      );
    }
  }
}
```

y agregar el import arriba: `import { User } from '../../models/User';`

**4. Frontend — tipos** (`frontend/src/types/index.ts`, en `NetworkingEvent`): `maxPerCompany: number;`

**5. Frontend — API** (`frontend/src/api/events.ts`, en `EventPayload`): `maxPerCompany: number;`

**6. Frontend — formulario** (`frontend/src/pages/organizer/EventFormPage.tsx`):

```tsx
// en interface EventFormValues:
maxPerCompany: number;

// en initialValues del <Form>: agregar  maxPerCompany: 0

// en handleSubmit, dentro de payload:
maxPerCompany: values.maxPerCompany,

// un nuevo campo, por ejemplo debajo del Cupo:
<Form.Item name="maxPerCompany" label="Máximo por empresa (0 = sin límite)">
  <InputNumber min={0} style={{ width: '100%' }} />
</Form.Item>
```

**7. Mostrarlo** (opcional) en `EventDetailPage.tsx`, dentro de `<Descriptions>`:

```tsx
{event.maxPerCompany > 0 && (
  <Descriptions.Item label="Máximo por empresa">{event.maxPerCompany}</Descriptions.Item>
)}
```

**Probar:** editar "Demo en vivo" con máximo 1; inscribir a Lucía (TechNova); registrar otra cuenta con empresa "TechNova" e intentar inscribirse → notificación "Ya se inscribieron 1 personas de TechNova…".

### 10.3 Ejemplo resuelto 2: "calificar un evento con estrellas"

**Pedido:** los inscriptos pueden calificar de 1 a 5 estrellas un evento que ya terminó, y en el detalle se ve el promedio.

**Decisión:** la calificación es de *un usuario sobre un evento* → ya existe esa relación: **Registration**. Agregamos ahí el campo (no hace falta una entidad nueva).

**1. Modelo** — `backend/src/models/Registration.ts`

```ts
// interface IRegistration:
rating: number | null;

// registrationSchema:
rating: { type: Number, min: 1, max: 5, default: null },
```

**2. Validación** — `backend/src/modules/registrations/registrations.schemas.ts`

```ts
export const rateEventSchema = z.object({
  rating: z.number().int().min(1, 'Mínimo 1 estrella').max(5, 'Máximo 5 estrellas'),
});
export type RateEventInput = z.infer<typeof rateEventSchema>;
```

**3. Service** — `registrations.service.ts` (agregar `forbidden` al import de `AppError`):

```ts
export async function rateEvent(eventId: string, userId: string, rating: number) {
  const event = await findEventOrFail(eventId);
  if (event.endDate > new Date()) {
    throw badRequest('Solo podés calificar eventos que ya terminaron', 'EVENT_NOT_FINISHED');
  }
  const registration = await Registration.findOne({ user: userId, event: event._id, status: 'confirmed' });
  if (!registration) throw forbidden('Solo los inscriptos pueden calificar el evento', 'NOT_REGISTERED');
  registration.rating = rating;
  await registration.save();
  return registration.toJSON();
}
```

**4. Controller** — `registrations.controller.ts`:

```ts
export const rate = asyncHandler(async (req, res) => {
  const { rating } = req.body as RateEventInput; // importar RateEventInput desde ./registrations.schemas
  res.json(await registrationsService.rateEvent(req.params.id, getAuthUser(req).id, rating));
});
```

**5. Ruta** — `registrations.routes.ts` (importar `rateEventSchema`):

```ts
router.put(
  '/events/:id/rating',
  ...participantOnly,
  validate({ params: idParamsSchema, body: rateEventSchema }),
  registrationsController.rate,
);
```

**6. Promedio en el detalle** — `backend/src/modules/events/events.service.ts`, en `getEventDetail`, antes del `return`:

```ts
const [ratingStats] = await Registration.aggregate<{ avg: number; count: number }>([
  { $match: { event: event._id, rating: { $ne: null } } },
  { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
]);
```

y en el objeto que devuelve:

```ts
averageRating: ratingStats ? Math.round(ratingStats.avg * 10) / 10 : null,
ratingsCount: ratingStats?.count ?? 0,
myRating: myRegistration?.rating ?? null,
```

**7. Frontend — tipos** (`types/index.ts`, en `EventDetail`):

```ts
averageRating: number | null;
ratingsCount: number;
myRating: number | null;
```

**8. Frontend — API** (`api/registrations.ts`):

```ts
rate: (eventId: string, rating: number) =>
  api.put(`/events/${eventId}/rating`, { rating }).then((res) => res.data),
```

**9. Frontend — página** (`pages/EventDetailPage.tsx`, importar `Rate` de `antd`). Debajo del título:

```tsx
{event.averageRating !== null && (
  <Space style={{ marginBottom: 12 }}>
    <Rate disabled allowHalf value={event.averageRating} />
    <Typography.Text type="secondary">
      {event.averageRating} ({event.ratingsCount} calificaciones)
    </Typography.Text>
  </Space>
)}
```

Y en `renderAction`, en el bloque `if (event.isRegistered)`, agregar dentro del `<Space>`:

```tsx
{isPast && (
  <Card size="small" title="Tu calificación">
    <Rate
      value={event.myRating ?? 0}
      onChange={async (value) => {
        await registrationsApi.rate(event._id, value);
        feedback.success('¡Gracias por calificar!');
        load();
      }}
    />
  </Card>
)}
```

**Probar:** login como participante → Eventos → "Pasados" → "Encuentro de Sustentabilidad Empresarial" (Lucía está inscripta) → calificar.

### 10.4 Cambios típicos y qué archivos tocar

| Pedido | Archivos |
|--------|----------|
| **Agregar un rubro o interés nuevo** | Solo `backend/src/constants/catalogs.ts` (el front lo toma de `GET /api/catalogs`). |
| **Agregar un campo al perfil** (ej. teléfono) | `models/User.ts` (interface + schema) → `modules/users/users.schemas.ts` (`updateMeSchema`) → (si va en el registro) `modules/auth/auth.schemas.ts` → front: `types/index.ts` (`User`), `api/users.ts` (`UpdateProfilePayload`), `pages/ProfilePage.tsx` (`Form.Item`). |
| **Cambiar el algoritmo de sugerencias** (ej. sumar 2 puntos si son de la misma empresa) | `modules/networking/networking.service.ts`: agregar `sameCompany: 2` a `SCORE_WEIGHTS`, calcular `const sameCompany = !!me.company && candidate.company === me.company;`, sumarlo al `score` y agregar el motivo a `reasons`. Actualizar el texto de la fórmula en `pages/participant/NetworkingPage.tsx`. |
| **Nuevo filtro en el listado de eventos** (ej. "solo online") | `modules/events/events.schemas.ts` (`listEventsQuerySchema`: `online: z.enum(['true','false']).optional()`) → `events.service.ts` (`if (query.online) filter.isOnline = query.online === 'true'`) → front `api/events.ts` (`EventFilters`) → `pages/EventsPage.tsx` (un `Switch` o `Select` que llame a `updateFilters`). |
| **Agregar una columna al Excel/CSV** (ej. bio) | `modules/registrations/registrations.service.ts`: agregar el campo al `select` del `populate('user', ...)`, al tipo `RegistrantRow`, a `EXPORT_COLUMNS` y al `map` de `rows`. |
| **Agregar una página nueva** | Crear `frontend/src/pages/MiPagina.tsx` → agregar `<Route path="/mi-pagina" element={<MiPagina />} />` en `routes/AppRoutes.tsx` (dentro de `ProtectedRoute`/`RoleRoute` si corresponde) → agregar el ítem al menú en `layouts/MainLayout.tsx`. |
| **Cambiar cuánto dura la sesión** | `JWT_EXPIRES_IN` en `backend/.env` (ej. `2h`) y reiniciar. |
| **Permitir que los organizadores también se inscriban** | En `modules/registrations/registrations.routes.ts` cambiar `requireRole('participant')` por `requireRole('participant', 'organizer')` en las rutas de inscripción, y en `pages/EventDetailPage.tsx` quitar el bloque `if (user.role === 'organizer')`. |

---

## 11. Glosario

| Término | Significado |
|---------|-------------|
| **API REST** | Interfaz HTTP donde cada URL representa un recurso (`/events`) y el método indica la acción (GET leer, POST crear, PUT/PATCH modificar, DELETE borrar). |
| **JWT** | JSON Web Token: credencial firmada que el servidor entrega en el login y el cliente envía en cada request. |
| **bcrypt** | Algoritmo para *hashear* contraseñas (irreversible, con sal y lento a propósito). |
| **Hash** | Resultado de una función de un solo sentido: no se puede volver a la contraseña original. |
| **Middleware** | Función que intercepta la request antes del controller (`req, res, next`). |
| **ODM** | Object Document Mapper (Mongoose): mapea objetos JS ↔ documentos de MongoDB. |
| **Schema / Model** | En Mongoose: la definición de la forma de un documento / la clase para consultarlo. |
| **populate** | Reemplazar un id referenciado por el documento completo (el "JOIN" de Mongoose). |
| **Índice único** | Regla de la base que impide dos documentos con el mismo valor en ciertos campos. |
| **CORS** | Cross-Origin Resource Sharing: permiso que da el servidor para que una página de otro dominio lea sus respuestas. |
| **Seed** | Script que carga datos iniciales en la base (migración inicial). |
| **Idempotente** | Que ejecutarlo varias veces da el mismo resultado que una vez. |
| **Variables de entorno (env vars)** | Configuración externa al código (`.env`): URLs, claves, puertos. |
| **Bucket (S3)** | "Carpeta" raíz de almacenamiento de archivos en AWS S3. |
| **IAM** | Servicio de AWS para usuarios y permisos (le damos a la app solo los permisos mínimos). |
| **Zod** | Librería para declarar esquemas de validación y obtener tipos TypeScript. |
| **Interceptor (axios)** | Función que se ejecuta antes de cada request o después de cada respuesta (agrega el token, maneja errores). |
| **Context (React)** | Estado global accesible desde cualquier componente (ej. `AuthContext` con el usuario logueado). |
| **ErrorBoundary** | Componente de React que atrapa errores de renderizado de sus hijos y muestra una pantalla alternativa. |
| **Polling** | Consultar al servidor cada cierto tiempo para ver si hay novedades. |
| **Rate limit** | Límite de requests por IP en un período de tiempo. |
| **Status codes** | 200 OK, 201 creado, 204 sin contenido, 400 datos inválidos, 401 no autenticado, 403 sin permiso, 404 no existe, 409 conflicto, 500 error del servidor. |
| **Render** | Plataforma de hosting en la nube donde se despliegan el backend (Web Service) y el frontend (Static Site). |
| **Vite** | Herramienta que levanta el servidor de desarrollo del frontend y compila para producción. |

---

## 12. Mapa de archivos importantes

| # | Archivo | Para qué sirve |
|---|---------|----------------|
| 1 | `backend/src/index.ts` | Arranque: valida env, conecta a Mongo, levanta el servidor, maneja errores fatales. |
| 2 | `backend/src/app.ts` | Arma Express: middlewares en orden, archivos estáticos, rutas, 404 y errorHandler. |
| 3 | `backend/src/routes.ts` | Monta todos los módulos bajo `/api`. |
| 4 | `backend/src/config/env.ts` | Lee y valida las variables de entorno con Zod. |
| 5 | `backend/src/models/*.ts` | Los 6 modelos de Mongoose y sus relaciones. |
| 6 | `backend/src/middlewares/auth.ts` | `authenticate`, `requireRole`, `getAuthUser`. |
| 7 | `backend/src/middlewares/errorHandler.ts` | Traduce todos los errores a JSON y los loguea. |
| 8 | `backend/src/utils/logger.ts` | Configuración de winston (archivos y consola). |
| 9 | `backend/src/modules/auth/auth.service.ts` | Registro, login, firma y verificación del JWT. |
| 10 | `backend/src/modules/events/events.service.ts` | Listado, detalle, creación/edición y **ownership** de eventos. |
| 11 | `backend/src/modules/registrations/registrations.service.ts` | Reglas de inscripción y exportación CSV/Excel. |
| 12 | `backend/src/modules/networking/networking.service.ts` | Algoritmo de sugerencias. |
| 13 | `backend/src/services/storage/` | Guardado de imágenes local o en S3. |
| 14 | `backend/src/seed/seedDatabase.ts` | Datos de demo. |
| 15 | `backend/src/scripts/smoke.ts` | Prueba automática de toda la API. |
| 16 | `frontend/src/App.tsx` | Proveedores globales (AntD en español, router, sesión). |
| 17 | `frontend/src/routes/AppRoutes.tsx` | Todas las rutas y cuáles requieren login/rol. |
| 18 | `frontend/src/api/client.ts` | axios: agrega el token y maneja los errores. |
| 19 | `frontend/src/context/AuthContext.tsx` | Usuario logueado, login, registro y logout. |
| 20 | `frontend/src/layouts/MainLayout.tsx` | Encabezado, menú según rol, badge de mensajes. |
| 21 | `frontend/src/pages/EventDetailPage.tsx` | Detalle de evento e inscripción. |
| 22 | `frontend/src/pages/organizer/EventFormPage.tsx` | Crear/editar evento, portada y agenda. |
| 23 | `frontend/src/components/ErrorBoundary.tsx` | Pantalla "Algo salió mal" + reporte al backend. |
| 24 | `frontend/src/context/ThemeContext.tsx` + `components/ThemeToggle.tsx` | Modo claro/oscuro: guarda la preferencia y anima el cambio (círculo que se expande desde el botón). |
