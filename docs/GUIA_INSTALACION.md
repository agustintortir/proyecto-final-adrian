# Guía de instalación (Windows)

Checklist para instalar y dejar funcionando NetworkingHub en una computadora con Windows. Todos los comandos son para **PowerShell** (botón Inicio → escribir "PowerShell"). Se pueden copiar y pegar.

---

## 0. Subir el repo a GitHub (desde la compu donde se desarrolló)

El repo local ya tiene los commits en la rama `main`. Para subirlo a `https://github.com/agustintortir/proyecto-final-adrian`:

**Opción A — el repo ya existe en GitHub (vacío, sin README):**

```powershell
cd "D:\PROYECTOS\Proyecto Final - Adrian"
git remote add origin https://github.com/agustintortir/proyecto-final-adrian.git
git push -u origin main
```

**Opción B — con GitHub CLI** (crea el repo y sube en un paso):

```powershell
gh auth login
gh repo create agustintortir/proyecto-final-adrian --public --source . --remote origin --push
```

> Si GitHub rechaza el push porque el repo remoto ya tiene un commit (por ejemplo un README creado desde la web): `git pull origin main --allow-unrelated-histories`, resolver conflictos si los hay, y volver a `git push -u origin main`.

---

## 1. Prerrequisitos

| Programa | Link | Verificación |
|----------|------|--------------|
| **Node.js 22 LTS** (o 20+) | https://nodejs.org/es (botón "LTS") | `node -v` → `v22.x.x` y `npm -v` |
| **Git** | https://git-scm.com/download/win | `git --version` |
| **VS Code** | https://code.visualstudio.com | — |
| (opcional) **Claude Code** | https://claude.com/claude-code | `claude --version` |
| (opcional, plan B) **Docker Desktop** | https://www.docker.com/products/docker-desktop | `docker --version` |

> Después de instalar Node, **cerrá y volvé a abrir PowerShell** para que reconozca `node` y `npm`.

---

## 2. Crear la base de datos gratis en MongoDB Atlas

1. Entrar a https://www.mongodb.com/cloud/atlas/register y crear una cuenta (con Google es más rápido). No pide tarjeta.
2. **Create a cluster** → elegir **M0 (Free)** → proveedor AWS, región la más cercana (ej. São Paulo `sa-east-1`) → **Create Deployment**.
3. Aparece "Connect to Cluster0": crear el **usuario de base de datos**:
   - Username: `networking`
   - Password: generá una **sin caracteres especiales** (letras y números) para evitar problemas. Anotala.
   - **Create Database User**.
4. **Network Access** (menú izquierdo, sección Security) → **Add IP Address** → **Allow Access from Anywhere** (`0.0.0.0/0`) → Confirm. *(Necesario para la demo y para Render; tarda ~1 minuto en activarse.)*
5. **Database** → botón **Connect** → **Drivers** → copiar la cadena de conexión. Se ve así:
   ```
   mongodb+srv://networking:<db_password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
   ```
6. Armar la URI final: reemplazar `<db_password>` por la contraseña y **agregar el nombre de la base `networking` después de `.net/`**:
   ```
   mongodb+srv://networking:MiPassword123@cluster0.abcde.mongodb.net/networking?retryWrites=true&w=majority&appName=Cluster0
   ```
   > Si no ponés `/networking`, los datos se guardan en una base llamada `test` (funciona igual, pero queda desprolijo).

**Problemas típicos con Atlas**

- **La contraseña tiene caracteres especiales** (`@ : / ? # [ ] %`): hay que codificarlos (URL-encode). Ej: `@` → `%40`, `#` → `%23`. Más fácil: cambiar la contraseña por una solo con letras y números (Database Access → Edit → Edit Password).
- **"IP not whitelisted" / timeout al conectar**: revisar el paso 4 (Network Access con `0.0.0.0/0`).
- **Red de la facultad bloquea el puerto 27017** (timeout aunque la IP esté permitida): conectarse al **hotspot del celular** o usar el plan B/C.

---

## 3. Planes alternativos si no hay Atlas / internet

**Plan B — MongoDB local con Docker** (necesita Docker Desktop abierto):

```powershell
docker compose up -d
```
y en `backend\.env`:
```
MONGODB_URI=mongodb://localhost:27017/networking
```

**Plan B' — MongoDB Community Server instalado**: descargar de https://www.mongodb.com/try/download/community (instalar "as a Service"), y usar la misma URI `mongodb://localhost:27017/networking`.

**Plan C — base en memoria (sin instalar nada más):**

```powershell
npm run dev:memory
```
Levanta backend + frontend con una MongoDB en memoria y el seed ya cargado. Los datos se pierden al cerrar. **La primera vez descarga ~600 MB**: correrlo al menos una vez antes del día de la defensa (con buena conexión). Si la primera vez falla con `spawn EBUSY`, volver a ejecutarlo (es el antivirus escaneando el archivo recién descargado).

---

## 4. Clonar e instalar

```powershell
cd $HOME\Documents
git clone https://github.com/agustintortir/proyecto-final-adrian.git
cd proyecto-final-adrian
npm run install:all
```

`install:all` instala las dependencias de la raíz, del backend y del frontend (tarda 2–4 minutos).

---

## 5. Configurar las variables de entorno

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Generar una clave secreta para los tokens:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Abrir `backend\.env` (con VS Code: `code backend\.env`) y completar **dos** valores:

```
MONGODB_URI=mongodb+srv://networking:MiPassword123@cluster0.abcde.mongodb.net/networking?retryWrites=true&w=majority
JWT_SECRET=<pegar la clave generada>
```

El resto de los valores ya sirven para trabajar localmente. `frontend\.env` no hace falta tocarlo.

> Si falta alguna variable, el backend **no arranca** y muestra un mensaje en español diciendo cuál falta.

---

## 6. Cargar los datos iniciales y levantar

```powershell
npm run seed
```

Salida esperada (resumida):

```
MongoDB conectado (host: ..., base: networking)
Seed completado. Registros creados:
┌───────────────────┬────────┐
│ usuarios          │ 14     │
│ eventos           │ 6      │
│ sesionesDeAgenda  │ 23     │
│ inscripciones     │ 25     │
│ conexiones        │ 8      │
│ mensajes          │ 6      │
└───────────────────┴────────┘
Credenciales de prueba (todas con la contraseña Demo1234!): ...
```

Si se corre de nuevo dice "La base ya tenía datos de demo: no se duplicó nada". Para empezar de cero: `npm run seed:reset`.

Levantar todo:

```powershell
npm run dev
```

Abrir:

- Frontend: **http://localhost:5173**
- Salud de la API: **http://localhost:4000/api/health** → `{"status":"ok","db":"connected",...}`

Para detener: `Ctrl + C` en la terminal.

---

## 7. Checklist de verificación

- [ ] `http://localhost:4000/api/health` responde `"status":"ok"` y `"db":"connected"`.
- [ ] Login con **organizador@demo.com / Demo1234!** → entra a "Mi panel" con estadísticas.
- [ ] Organizador: **Crear evento** → guardar → agregar una sesión de agenda → subir portada.
- [ ] Organizador: en "Mi panel" → ícono de inscriptos de "Expo Pyme 2026" → **Descargar CSV** y **Descargar Excel** (abrirlos con Excel: tildes bien, columnas separadas).
- [ ] Cerrar sesión. Login con **participante@demo.com / Demo1234!**.
- [ ] Eventos → abrir el evento recién creado → **Inscribirme** → aparece en "Mis eventos".
- [ ] **Networking**: la primera sugerencia es Nicolás Díaz con puntaje 9 y sus motivos.
- [ ] **Contactos** → Recibidas → aceptar la solicitud de Martina Sánchez.
- [ ] **Mensajes** → abrir la conversación con Juan Pérez (tiene 1 sin leer) → enviar un mensaje.
- [ ] Abrir `http://localhost:4000/api/debug/error` y verificar que aparece en `backend\logs\error-<fecha>.log`.
- [ ] (opcional) `npm run smoke` → "Resultado: 36/36 pruebas OK".

---

## 8. Troubleshooting (los 10 errores más probables)

| # | Síntoma | Solución |
|---|---------|----------|
| 1 | `npm : No se puede cargar el archivo ... npm.ps1 porque la ejecución de scripts está deshabilitada` | PowerShell bloquea scripts. Ejecutar una vez: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` y responder `S`. (O usar "Símbolo del sistema"/cmd.) |
| 2 | `node` / `npm` "no se reconoce como comando" | Reinstalar Node LTS marcando "Add to PATH" y **reabrir** PowerShell. |
| 3 | `[ERROR] Configuración inválida ... Falta MONGODB_URI` | No existe `backend\.env` o está vacío. Repetir el paso 5. |
| 4 | `No se pudo conectar a MongoDB` / `querySrv ENOTFOUND` / timeout | Revisar la URI (usuario, contraseña, cluster), Network Access `0.0.0.0/0` en Atlas, o la red bloquea el puerto → hotspot / plan B / plan C. |
| 4b | `querySrv ECONNREFUSED _mongodb._tcp.cluster0...` | Node no logra usar el DNS del sistema (pasa con algunas VPN/antivirus/redes). El backend ya lo resuelve solo usando DNS públicos (8.8.8.8 / 1.1.1.1) y lo avisa con un `warn` en la consola. Si igual falla, la red bloquea el DNS: probar con el hotspot del celular. |
| 5 | `bad auth : authentication failed` | Usuario o contraseña de la **base** (no de la cuenta de Atlas) incorrectos, o caracteres especiales sin codificar. |
| 6 | `El puerto 4000 ya está en uso` o Vite: `Port 5173 is in use` | Hay otra instancia corriendo. Cerrar la otra terminal, o: `Get-NetTCPConnection -LocalPort 4000 \| Select OwningProcess` y `Stop-Process -Id <id>`. |
| 7 | En el navegador: "No se pudo conectar con el servidor" | El backend no está levantado o se cayó: mirar la terminal `[back]`. Verificar `VITE_API_URL` en `frontend\.env` (debe terminar en `/api`). |
| 8 | Error de **CORS** en la consola del navegador | `CORS_ORIGIN` en `backend\.env` tiene que ser exactamente la URL del frontend (`http://localhost:5173`, sin `/` al final). Reiniciar el backend. |
| 9 | Versión de Node vieja (errores raros al instalar, `fetch is not defined`) | `node -v` debe ser 20 o superior. Instalar la LTS actual. |
| 10 | Cambié un `.env` y no toma el cambio | Las variables se leen al arrancar: cortar con `Ctrl + C` y volver a `npm run dev`. En el frontend, las variables deben empezar con `VITE_`. |
| + | "Tu sesión expiró" al abrir la app | El token venció (dura 1 día) o se cambió `JWT_SECRET`. Volver a iniciar sesión. |
| + | `npm run install:all` falla por proxy/red | Reintentar con otra red; si persiste, borrar `node_modules` y `package-lock.json` de la carpeta que falla y reintentar. |

---

## 9. (Opcional) Guardar imágenes en AWS S3

Por defecto las imágenes se guardan en `backend\uploads` (`STORAGE_DRIVER=local`). Para usar S3:

1. **Crear el bucket**: consola de AWS → S3 → Create bucket → nombre único (ej. `networkinghub-imagenes-2026`), región `us-east-1`. En "Block Public Access" **destildar** "Block all public access" y confirmar.
2. **Política de lectura pública** solo para las carpetas de imágenes: bucket → Permissions → Bucket policy:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Sid": "LecturaPublicaImagenes",
         "Effect": "Allow",
         "Principal": "*",
         "Action": "s3:GetObject",
         "Resource": [
           "arn:aws:s3:::networkinghub-imagenes-2026/avatars/*",
           "arn:aws:s3:::networkinghub-imagenes-2026/covers/*"
         ]
       }
     ]
   }
   ```
3. **Usuario IAM con permisos mínimos**: IAM → Users → Create user (`networkinghub-app`) → Attach policies directly → Create policy (JSON):
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": ["s3:PutObject", "s3:DeleteObject"],
         "Resource": "arn:aws:s3:::networkinghub-imagenes-2026/*"
       }
     ]
   }
   ```
   Luego el usuario → Security credentials → **Create access key** (tipo "Application running outside AWS") → copiar Access key y Secret.
4. **Variables** en `backend\.env`:
   ```
   STORAGE_DRIVER=s3
   AWS_REGION=us-east-1
   AWS_ACCESS_KEY_ID=AKIA...
   AWS_SECRET_ACCESS_KEY=...
   AWS_S3_BUCKET=networkinghub-imagenes-2026
   ```
5. Reiniciar el backend y subir un avatar: la URL de la imagen debe empezar con `https://networkinghub-imagenes-2026.s3.us-east-1.amazonaws.com/avatars/...`.

> **Nunca subas `.env` a GitHub** (ya está en `.gitignore`). Si una clave de AWS se filtra, desactivala en IAM.

---

## 10. (Opcional) Deploy en Render

El archivo `render.yaml` define los dos servicios. Pasos:

1. Tener el repo en GitHub (paso 0) y la base en Atlas con `0.0.0.0/0` habilitado.
2. Crear cuenta en https://render.com (con GitHub).
3. **New → Blueprint** → elegir el repo `proyecto-final-adrian` → Render detecta `render.yaml` y muestra `networkinghub-api` y `networkinghub-web`.
4. Completar las variables que pide (las marcadas `sync: false`):
   - `MONGODB_URI`: la URI de Atlas.
   - `CORS_ORIGIN`: `https://networkinghub-web.onrender.com` (la URL del front; si Render le asigna otra, usar esa).
   - `PUBLIC_BASE_URL`: `https://networkinghub-api.onrender.com`.
   - `VITE_API_URL`: `https://networkinghub-api.onrender.com/api`.
   - S3 no se pide: el blueprint usa `STORAGE_DRIVER=local`. Para activarlo más adelante, en el servicio `networkinghub-api` → **Environment**: cambiar `STORAGE_DRIVER` a `s3` y agregar las 4 variables `AWS_*` (ver §9).
   - `JWT_SECRET` se genera solo.
5. **Apply / Deploy**. Esperar a que ambos queden "Live".
6. Si la URL real de algún servicio es distinta a la que pusiste: corregir `CORS_ORIGIN` / `VITE_API_URL` en Environment y hacer **Manual Deploy** del servicio (el front necesita rebuild para tomar `VITE_API_URL`).
7. **Cargar los datos de demo en Atlas** desde tu compu (con `backend\.env` apuntando a la misma URI): `npm run seed`.
8. Probar `https://networkinghub-api.onrender.com/api/health` y luego el front.

**Avisos importantes del plan gratuito:**
- El backend **"se duerme"** tras 15 minutos sin uso: la primera request tarda **~50 segundos**. **Antes de la defensa, abrir `/api/health` y esperar a que responda.**
- El disco de Render es efímero: con `STORAGE_DRIVER=local` las imágenes subidas se pierden en cada deploy/reinicio. Para producción, usar S3.

---

## 11. Plan rápido con Claude Code

Si en la otra compu está instalado Claude Code, abrir PowerShell en la carpeta del proyecto, ejecutar `claude` y pegar:

```
Este repo es un proyecto MERN + TypeScript (backend/ con Express y frontend/ con React + Vite).
Necesito dejarlo funcionando en esta compu con Windows:
1. Verificá que Node sea 20 o superior (node -v) y que npm funcione.
2. Instalá las dependencias con "npm run install:all".
3. Creá backend/.env y frontend/.env a partir de los .env.example. Para MONGODB_URI te paso
   la URI de Atlas: <PEGAR URI>. Generá un JWT_SECRET aleatorio.
4. Corré "npm run seed" y después "npm run dev".
5. Verificá que http://localhost:4000/api/health responda ok con db connected y que el login
   funcione con organizador@demo.com y participante@demo.com (contraseña Demo1234!) usando la API.
6. Si algo falla, diagnosticá y arreglalo SIN cambiar la funcionalidad del sistema. Si Atlas no
   conecta por la red, usá "npm run dev:memory" como alternativa.
Seguí docs/GUIA_INSTALACION.md como referencia.
```

---

## 12. Día de la defensa — checklist previo

- [ ] La noche anterior: `git pull`, `npm run install:all`, `npm run seed:reset` (deja los datos de demo prolijos) y probar el checklist del punto 7.
- [ ] Correr `npm run dev:memory` al menos una vez (para que el plan C ya tenga el binario descargado).
- [ ] Si se usa Render: abrir `https://networkinghub-api.onrender.com/api/health` **10 minutos antes** y esperar que responda; después abrir el front.
- [ ] Probar internet en el aula. Si Atlas no conecta → hotspot del celular → si no, `npm run dev:memory`.
- [ ] Tener abiertas las pestañas: front (`/login`), `/api/health`, el repo en GitHub, VS Code con el proyecto.
- [ ] Tener abierta la carpeta `backend\logs` (o el archivo `error-<fecha>.log` en VS Code) para mostrar los logs.
- [ ] Tener a mano `docs/GUIA_DEFENSA.md` (guion de demo y preguntas).
- [ ] Desactivar notificaciones de la compu y subir el zoom del navegador (Ctrl + +) para que se vea desde lejos.
