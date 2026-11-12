# NetworkingHub — Plataforma de Eventos de Networking Empresarial

Trabajo Práctico Final de **Programación III**. Aplicación web full-stack (MERN + TypeScript) donde **organizadores** publican eventos empresariales (charlas, ferias y rondas de negocios) con su agenda, y **participantes** se inscriben, arman su agenda, reciben sugerencias de personas con quienes conectar y se escriben mensajes.

## Funcionalidades

- **Registro y login** con dos roles: organizador y participante (JWT + bcrypt).
- **Organizadores**: crean, editan y cancelan eventos; cargan la agenda (sesiones con horario, orador y sala); suben una portada; ven un panel con estadísticas; **descargan el listado de inscriptos en CSV o Excel**.
- **Participantes**: exploran eventos con filtros (tipo, texto, fechas), se inscriben (con control de cupo y duplicados), ven su **agenda consolidada**, reciben **sugerencias de networking** según rubro, intereses y eventos en común, envían solicitudes de contacto y **chatean** con sus contactos.
- Perfil editable con **foto (avatar)** guardada en disco local o en **AWS S3**.
- **Modo claro / oscuro** con animación (botón luna/sol en el encabezado); recuerda la preferencia.
- **Manejo de errores robusto**: mensajes claros en pantalla y **logs en archivos de texto** (`backend/logs/`), incluidos los errores del navegador.
- **Seed** (migración inicial) con datos de demo y **smoke test** automático de la API.
- Listo para **deploy en Render** (`render.yaml`).

## Stack

| Capa | Tecnologías |
|------|-------------|
| Frontend | React 18, TypeScript, Vite, Ant Design 5 (modo claro/oscuro), React Router 7, axios, dayjs |
| Backend | Node.js, Express 4, TypeScript, Mongoose 8, Zod, JWT, bcryptjs, winston + morgan, helmet, cors, express-rate-limit, multer, exceljs, AWS SDK v3 (S3) |
| Base de datos | MongoDB (Atlas M0 gratuito, Docker o local) |
| Deploy | Render (Web Service + Static Site) |

## Estructura

```
/
├─ package.json          # scripts para todo el proyecto (install:all, dev, seed, build...)
├─ render.yaml           # deploy en Render
├─ docker-compose.yml    # MongoDB local con Docker (plan B)
├─ docs/                 # guías de defensa, instalación y decisiones
├─ backend/
│  ├─ .env.example
│  ├─ logs/              # archivos de log (se generan solos)
│  └─ src/
│     ├─ index.ts        # arranque
│     ├─ app.ts          # middlewares + rutas + manejo de errores
│     ├─ routes.ts       # monta todos los módulos en /api
│     ├─ config/         # env (validado con zod), db, rutas de carpetas
│     ├─ constants/      # catálogos: rubros, intereses, tipos, estados
│     ├─ middlewares/    # auth, requireRole, validate, errorHandler, upload, rateLimit...
│     ├─ models/         # User, Event, AgendaItem, Registration, Connection, Message
│     ├─ modules/<x>/    # routes + controller + service + schemas por módulo
│     ├─ services/storage/ # StorageService: local o S3
│     ├─ seed/           # migración inicial
│     ├─ scripts/        # smoke test y modo "base en memoria"
│     └─ utils/          # logger, AppError, asyncHandler, exportadores CSV/XLSX...
└─ frontend/
   ├─ .env.example
   └─ src/
      ├─ api/            # axios + un archivo por recurso
      ├─ context/        # AuthContext, mensajes no leídos
      ├─ routes/         # AppRoutes, ProtectedRoute, RoleRoute
      ├─ layouts/        # MainLayout (menú según rol), AuthLayout
      ├─ pages/          # 13 páginas (públicas, participante, organizador)
      ├─ components/     # tarjetas, agenda, editor de agenda, ErrorBoundary...
      ├─ hooks/          # useCatalogs
      ├─ types/          # tipos de las respuestas de la API
      └─ utils/          # formato de fechas, descargas, notificaciones
```

## Cómo levantarlo localmente (5 pasos)

Requisitos: **Node.js 20 o superior** (recomendado 22 LTS) y una base **MongoDB** (Atlas gratis, Docker o local). Ver [docs/GUIA_INSTALACION.md](docs/GUIA_INSTALACION.md) para el paso a paso detallado en Windows.

```powershell
# 1) Clonar e instalar dependencias (raíz, backend y frontend)
git clone https://github.com/agustintortir/proyecto-final-adrian.git
cd proyecto-final-adrian
npm run install:all

# 2) Configurar variables de entorno
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
#    Editar backend\.env y completar MONGODB_URI y JWT_SECRET. Para generar un JWT_SECRET:
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# 3) Cargar los datos iniciales (migración / seed)
npm run seed

# 4) Levantar backend y frontend juntos
npm run dev

# 5) Abrir el navegador
#    Frontend: http://localhost:5173
#    API:      http://localhost:4000/api/health
```

> **Sin base de datos a mano:** `npm run dev:memory` levanta todo con una MongoDB en memoria y el seed ya cargado (los datos se pierden al cerrar).

## Credenciales de prueba

Todas las cuentas usan la contraseña **`Demo1234!`**

| Rol | Email | Notas |
|-----|-------|-------|
| Organizador | `organizador@demo.com` | Martín Rodríguez — 4 eventos (uno en borrador, uno finalizado) |
| Organizador | `organizadora2@demo.com` | Carolina Gómez — 2 eventos |
| Participante | `participante@demo.com` | Lucía Fernández — inscripta en 4 eventos, 2 contactos, 1 solicitud recibida, mensajes sin leer |
| Participante | `juan.perez@demo.com`, `sofia.martinez@demo.com`, `nicolas.diaz@demo.com`, … | 12 participantes en total (ver salida de `npm run seed`) |

## Scripts disponibles (desde la raíz)

| Script | Qué hace |
|--------|----------|
| `npm run install:all` | Instala dependencias de la raíz, backend y frontend |
| `npm run dev` | Levanta backend (puerto 4000) y frontend (puerto 5173) a la vez |
| `npm run dev:memory` | Igual que `dev` pero con MongoDB en memoria y seed automático (plan C) |
| `npm run seed` | Carga los datos de demo (no duplica si ya existen) |
| `npm run seed:reset` | Borra todo y vuelve a cargar los datos de demo |
| `npm run smoke` | Prueba automática de la API (36 verificaciones) con una base en memoria |
| `npm run build` | Compila backend (`backend/dist`) y frontend (`frontend/dist`) |
| `npm start` | Inicia el backend compilado |
| `npm run lint` | ESLint en backend y frontend |

## Endpoints principales (prefijo `/api`)

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/health` | público | Estado del servidor y de la base |
| GET | `/catalogs` | público | Rubros, intereses y tipos de evento |
| POST | `/auth/register` · `/auth/login` | público | Registro / login → `{ token, user }` |
| GET | `/auth/me` | logueado | Usuario del token |
| GET/PUT | `/users/me` | logueado | Ver / editar mi perfil |
| POST | `/users/me/avatar` | logueado | Subir foto (campo `image`, JPG/PNG/WEBP, máx. 2 MB) |
| GET | `/users?search=&industry=&interest=` | logueado | Directorio de participantes (paginado) |
| GET | `/users/:id` | logueado | Perfil público |
| GET | `/events?type=&search=&from=&to=&when=` | público | Eventos publicados (paginado) |
| GET | `/events/:id` | público | Detalle + agenda + inscriptos + cupos |
| GET | `/events/mine` | organizador | Mis eventos con conteo de inscriptos |
| POST/PUT/DELETE | `/events` · `/events/:id` | organizador dueño | Crear / editar / cancelar |
| POST | `/events/:id/cover` | organizador dueño | Subir portada |
| GET/POST | `/events/:id/agenda` | público / dueño | Agenda del evento |
| PUT/DELETE | `/agenda/:itemId` | organizador dueño | Editar / borrar sesión |
| POST/DELETE | `/events/:id/register` | participante | Inscribirse / cancelar |
| GET | `/registrations/me` | participante | Mis inscripciones + agenda consolidada |
| GET | `/events/:id/registrations` | organizador dueño | Inscriptos |
| GET | `/events/:id/registrations/export?format=csv\|xlsx` | organizador dueño | Descargar inscriptos |
| GET | `/networking/suggestions?eventId=` | participante | Sugerencias con puntaje y motivos |
| POST/GET | `/connections` | participante | Enviar solicitud / listar (`?status=&direction=`) |
| PATCH | `/connections/:id` | destinatario | Aceptar o rechazar |
| GET/POST | `/connections/:id/messages` | miembro de la conexión | Leer (marca leídos) / enviar mensajes |
| GET | `/messages/unread-count` | participante | Mensajes sin leer |
| POST | `/logs/client` | público (rate limit) | El frontend reporta errores |

Todos los errores responden con la forma `{ "error": { "message": "...", "code": "...", "details": ... } }`.

## Logs

- Se escriben en **`backend/logs/`** en formato JSON, un archivo por día, y se conservan 14 días:
  - `error-AAAA-MM-DD.log` → solo errores del servidor (500) y errores reportados por el navegador, con stack, método, URL y usuario.
  - `combined-AAAA-MM-DD.log` → todo: requests HTTP (morgan), avisos (400/401/403/404/409) y errores.
- En desarrollo también se ven coloreados en la consola.
- Para provocar un error a propósito: abrir `http://localhost:4000/api/debug/error` (solo fuera de producción).

## Documentación

- [docs/GUIA_DEFENSA.md](docs/GUIA_DEFENSA.md) — explicación completa del sistema para la exposición oral (arquitectura, modelo de datos, seguridad, guion de demo, preguntas probables, cómo hacer cambios en vivo).
- [docs/GUIA_INSTALACION.md](docs/GUIA_INSTALACION.md) — instalación paso a paso en Windows, MongoDB Atlas, troubleshooting, S3 y deploy en Render.
- [docs/DECISIONES.md](docs/DECISIONES.md) — decisiones de diseño y por qué.
