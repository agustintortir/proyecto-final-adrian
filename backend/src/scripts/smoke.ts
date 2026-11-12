/**
 * SMOKE TEST de la API (npm run smoke).
 *
 * Levanta una MongoDB EN MEMORIA (no toca tu base real), corre el seed, inicia el servidor
 * en un puerto libre y prueba los flujos principales con fetch. Al final muestra un resumen
 * y sale con código 1 si algo falló.
 *
 * La primera vez descarga el binario de MongoDB (~70 MB), puede tardar un poco.
 */
import type { AddressInfo } from 'net';
import type { Server } from 'http';
import { MongoMemoryServer } from 'mongodb-memory-server-core';

// ---------------------------------------------------------------------------
// Mini framework de pruebas
// ---------------------------------------------------------------------------
interface ApiResponse {
  status: number;
  headers: Headers;
  body: unknown;
  raw: Buffer;
}

let baseUrl = '';
const results: { name: string; ok: boolean; detail?: string }[] = [];

async function api(
  method: string,
  path: string,
  options: { token?: string; body?: unknown; form?: FormData } = {},
): Promise<ApiResponse> {
  const headers: Record<string, string> = {};
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  let body: FormData | string | undefined;
  if (options.form) body = options.form;
  else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }
  const res = await fetch(`${baseUrl}${path}`, { method, headers, body });
  const raw = Buffer.from(await res.arrayBuffer());
  const isJson = (res.headers.get('content-type') ?? '').includes('application/json');
  return {
    status: res.status,
    headers: res.headers,
    raw,
    body: isJson ? JSON.parse(raw.toString('utf8')) : null,
  };
}

function expectStatus(res: ApiResponse, expected: number) {
  if (res.status !== expected) {
    throw new Error(
      `esperaba HTTP ${expected} y llegó ${res.status}: ${JSON.stringify(res.body).slice(0, 300)}`,
    );
  }
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function check(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`  [OK]    ${name}`);
  } catch (error) {
    const detail = (error as Error).message;
    results.push({ name, ok: false, detail });
    console.log(`  [FALLA] ${name}\n          -> ${detail}`);
  }
}

// Tipos mínimos de las respuestas que usamos
type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

// ---------------------------------------------------------------------------
// Pruebas
// ---------------------------------------------------------------------------
async function run() {
  const state: Json = {};

  await check('GET /api/health responde ok con la base conectada', async () => {
    const res = await api('GET', '/api/health');
    expectStatus(res, 200);
    const body = res.body as Json;
    assert(
      body.status === 'ok' && body.db === 'connected',
      `respuesta inesperada ${JSON.stringify(body)}`,
    );
  });

  await check('GET /api/catalogs devuelve rubros e intereses', async () => {
    const res = await api('GET', '/api/catalogs');
    expectStatus(res, 200);
    const body = res.body as Json;
    assert(body.industries.length > 5 && body.interests.length > 5, 'catálogos vacíos');
  });

  await check('POST /api/auth/register crea un participante nuevo (201 + token)', async () => {
    const res = await api('POST', '/api/auth/register', {
      body: {
        name: 'Usuario Smoke',
        email: 'smoke@test.com',
        password: 'Smoke1234!',
        role: 'participant',
        company: 'Smoke SA',
        industry: 'Tecnología',
        interests: ['IA', 'Startups'],
      },
    });
    expectStatus(res, 201);
    const body = res.body as Json;
    assert(typeof body.token === 'string', 'no vino token');
    assert(body.user.passwordHash === undefined, 'la respuesta incluye passwordHash');
    state.smokeToken = body.token;
    state.smokeUserId = body.user._id;
  });

  await check('Registro con email repetido -> 409', async () => {
    const res = await api('POST', '/api/auth/register', {
      body: { name: 'Otro', email: 'smoke@test.com', password: 'Smoke1234!', role: 'participant' },
    });
    expectStatus(res, 409);
  });

  await check('Registro con datos inválidos -> 400 con detalle por campo', async () => {
    const res = await api('POST', '/api/auth/register', {
      body: { name: 'X', email: 'no-es-email', password: '123', role: 'admin' },
    });
    expectStatus(res, 400);
    const body = res.body as Json;
    assert(body.error.code === 'VALIDATION_ERROR', 'código de error inesperado');
    assert(
      Array.isArray(body.error.details) && body.error.details.length >= 3,
      'faltan detalles por campo',
    );
  });

  await check('Login organizador (seed)', async () => {
    const res = await api('POST', '/api/auth/login', {
      body: { email: 'organizador@demo.com', password: 'Demo1234!' },
    });
    expectStatus(res, 200);
    state.orgToken = (res.body as Json).token;
  });

  await check('Login participante (seed)', async () => {
    const res = await api('POST', '/api/auth/login', {
      body: { email: 'participante@demo.com', password: 'Demo1234!' },
    });
    expectStatus(res, 200);
    state.partToken = (res.body as Json).token;
    state.partUserId = (res.body as Json).user._id;
  });

  await check('Login con contraseña incorrecta -> 401', async () => {
    const res = await api('POST', '/api/auth/login', {
      body: { email: 'participante@demo.com', password: 'incorrecta' },
    });
    expectStatus(res, 401);
  });

  await check('GET /api/auth/me sin token -> 401', async () => {
    expectStatus(await api('GET', '/api/auth/me'), 401);
  });

  await check('GET /api/auth/me con token -> datos del usuario', async () => {
    const res = await api('GET', '/api/auth/me', { token: state.partToken });
    expectStatus(res, 200);
    assert((res.body as Json).email === 'participante@demo.com', 'email incorrecto');
  });

  await check('Participante intentando crear evento -> 403', async () => {
    const res = await api('POST', '/api/events', {
      token: state.partToken,
      body: { title: 'No debería', type: 'talk' },
    });
    expectStatus(res, 403);
  });

  const start = new Date(Date.now() + 5 * 24 * 3600 * 1000);
  start.setHours(10, 0, 0, 0);
  const end = new Date(start.getTime() + 4 * 3600 * 1000);

  await check('Organizador crea un evento (201)', async () => {
    const res = await api('POST', '/api/events', {
      token: state.orgToken,
      body: {
        title: 'Evento Smoke Test',
        type: 'talk',
        description: 'Evento creado por el smoke test automático.',
        location: 'Sala de pruebas',
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        capacity: 2,
        tags: ['IA'],
      },
    });
    expectStatus(res, 201);
    state.eventId = (res.body as Json)._id;
  });

  await check('Organizador agrega una sesión a la agenda (201)', async () => {
    const res = await api('POST', `/api/events/${state.eventId}/agenda`, {
      token: state.orgToken,
      body: {
        title: 'Sesión de apertura',
        speaker: 'Smoke Bot',
        startTime: start.toISOString(),
        endTime: new Date(start.getTime() + 3600 * 1000).toISOString(),
      },
    });
    expectStatus(res, 201);
  });

  await check('Sesión fuera del horario del evento -> 400', async () => {
    const res = await api('POST', `/api/events/${state.eventId}/agenda`, {
      token: state.orgToken,
      body: {
        title: 'Sesión fuera de rango',
        startTime: new Date(end.getTime() + 3600 * 1000).toISOString(),
        endTime: new Date(end.getTime() + 7200 * 1000).toISOString(),
      },
    });
    expectStatus(res, 400);
  });

  await check('Otro organizador no puede editar el evento -> 403', async () => {
    const login = await api('POST', '/api/auth/login', {
      body: { email: 'organizadora2@demo.com', password: 'Demo1234!' },
    });
    const res = await api('PUT', `/api/events/${state.eventId}`, {
      token: (login.body as Json).token,
      body: { title: 'Hackeado' },
    });
    expectStatus(res, 403);
  });

  await check('Participante se inscribe al evento (201)', async () => {
    const res = await api('POST', `/api/events/${state.eventId}/register`, {
      token: state.partToken,
    });
    expectStatus(res, 201);
  });

  await check('Inscripción duplicada -> 409', async () => {
    const res = await api('POST', `/api/events/${state.eventId}/register`, {
      token: state.partToken,
    });
    expectStatus(res, 409);
  });

  await check('Evento lleno (cupo 2) -> 409 EVENT_FULL', async () => {
    const second = await api('POST', `/api/events/${state.eventId}/register`, {
      token: state.smokeToken,
    });
    expectStatus(second, 201);
    const login = await api('POST', '/api/auth/login', {
      body: { email: 'juan.perez@demo.com', password: 'Demo1234!' },
    });
    const third = await api('POST', `/api/events/${state.eventId}/register`, {
      token: (login.body as Json).token,
    });
    expectStatus(third, 409);
    assert((third.body as Json).error.code === 'EVENT_FULL', 'código esperado EVENT_FULL');
  });

  await check('6 inscripciones SIMULTÁNEAS a un evento con cupo 2 -> solo entran 2', async () => {
    const created = await api('POST', '/api/events', {
      token: state.orgToken,
      body: {
        title: 'Evento carrera',
        type: 'talk',
        description: 'Prueba de inscripciones simultáneas.',
        location: 'Sala',
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        capacity: 2,
      },
    });
    expectStatus(created, 201);
    const raceEventId = (created.body as Json)._id;

    // 6 participantes nuevos
    const tokens: string[] = [];
    for (let i = 0; i < 6; i += 1) {
      const reg = await api('POST', '/api/auth/register', {
        body: {
          name: `Carrera ${i}`,
          email: `carrera${i}@test.com`,
          password: 'Smoke1234!',
          role: 'participant',
        },
      });
      expectStatus(reg, 201);
      tokens.push((reg.body as Json).token);
    }

    // Todas las inscripciones al mismo tiempo (Promise.all)
    const responses = await Promise.all(
      tokens.map((token) => api('POST', `/api/events/${raceEventId}/register`, { token })),
    );
    const ok = responses.filter((r) => r.status === 201).length;
    const full = responses.filter((r) => r.status === 409).length;
    assert(ok === 2 && full === 4, `entraron ${ok} y rechazadas ${full} (esperado 2 y 4)`);

    const detail = await api('GET', `/api/events/${raceEventId}`);
    assert((detail.body as Json).registrationsCount === 2, 'el cupo se superó');
  });

  await check('Editar solo el título NO borra etiquetas ni otros datos', async () => {
    const res = await api('PUT', `/api/events/${state.eventId}`, {
      token: state.orgToken,
      body: { title: 'Evento Smoke Test (editado)' },
    });
    expectStatus(res, 200);
    const body = res.body as Json;
    assert(body.title === 'Evento Smoke Test (editado)', 'no cambió el título');
    assert(
      body.tags.length === 1 && body.tags[0] === 'IA',
      `se perdieron las etiquetas: ${JSON.stringify(body.tags)}`,
    );
    assert(body.status === 'published', `cambió el estado: ${body.status}`);
  });

  await check('GET /api/events/:id muestra agenda, inscriptos e isRegistered', async () => {
    const res = await api('GET', `/api/events/${state.eventId}`, { token: state.partToken });
    expectStatus(res, 200);
    const body = res.body as Json;
    assert(body.registrationsCount === 2, `registrationsCount=${body.registrationsCount}`);
    assert(body.agenda.length === 1, 'agenda vacía');
    assert(body.isRegistered === true, 'isRegistered debería ser true');
  });

  await check('GET /api/events lista eventos públicos paginados', async () => {
    const res = await api('GET', '/api/events?limit=50');
    expectStatus(res, 200);
    const body = res.body as Json;
    assert(body.items.length >= 4, `pocos eventos: ${body.items.length}`);
    assert(!body.items.some((e: Json) => e.status === 'draft'), 'se listó un borrador');
  });

  await check('GET /api/registrations/me devuelve inscripciones y agenda', async () => {
    const res = await api('GET', '/api/registrations/me', { token: state.partToken });
    expectStatus(res, 200);
    const body = res.body as Json;
    assert(body.registrations.length >= 4 && body.agenda.length > 0, 'sin inscripciones/agenda');
  });

  await check('Sugerencias de networking con score y motivos', async () => {
    const res = await api('GET', '/api/networking/suggestions', { token: state.partToken });
    expectStatus(res, 200);
    const list = res.body as Json[];
    assert(list.length > 0, 'no hubo sugerencias');
    assert(list[0].score > 0 && list[0].reasons.length > 0, 'sugerencia sin score/motivos');
    // Ejemplo documentado en la guía: Nicolás Díaz es la mejor sugerencia para Lucía (score 9)
    const top = list[0];
    assert(
      top.user.name === 'Nicolás Díaz' && top.score === 9,
      `top inesperado: ${top.user.name} (${top.score})`,
    );
  });

  await check('Organizador no puede pedir sugerencias -> 403', async () => {
    expectStatus(await api('GET', '/api/networking/suggestions', { token: state.orgToken }), 403);
  });

  await check('Solicitud de conexión + aceptación + mensaje', async () => {
    const create = await api('POST', '/api/connections', {
      token: state.smokeToken,
      body: { recipientId: state.partUserId, message: 'Hola, ¡conectemos!' },
    });
    expectStatus(create, 201);
    const connectionId = (create.body as Json)._id;

    const duplicate = await api('POST', '/api/connections', {
      token: state.partToken,
      body: { recipientId: state.smokeUserId },
    });
    expectStatus(duplicate, 409); // duplicado en la dirección inversa

    const earlyMessage = await api('POST', `/api/connections/${connectionId}/messages`, {
      token: state.smokeToken,
      body: { content: 'Todavía no aceptó' },
    });
    expectStatus(earlyMessage, 403);

    const accept = await api('PATCH', `/api/connections/${connectionId}`, {
      token: state.partToken,
      body: { status: 'accepted' },
    });
    expectStatus(accept, 200);

    const send = await api('POST', `/api/connections/${connectionId}/messages`, {
      token: state.smokeToken,
      body: { content: 'Gracias por aceptar' },
    });
    expectStatus(send, 201);

    const unread = await api('GET', '/api/messages/unread-count', { token: state.partToken });
    expectStatus(unread, 200);
    assert((unread.body as Json).count >= 1, 'no hay mensajes sin leer');

    const messages = await api('GET', `/api/connections/${connectionId}/messages`, {
      token: state.partToken,
    });
    expectStatus(messages, 200);
    assert(
      (messages.body as Json[]).some((m) => m.content === 'Gracias por aceptar'),
      'no aparece el mensaje',
    );
  });

  await check('No se puede conectar con uno mismo -> 400', async () => {
    const res = await api('POST', '/api/connections', {
      token: state.partToken,
      body: { recipientId: state.partUserId },
    });
    expectStatus(res, 400);
  });

  await check('Export CSV de inscriptos (BOM + ; + datos)', async () => {
    const res = await api('GET', `/api/events/${state.eventId}/registrations/export?format=csv`, {
      token: state.orgToken,
    });
    expectStatus(res, 200);
    const text = res.raw.toString('utf8');
    assert(text.charCodeAt(0) === 0xfeff, 'falta el BOM UTF-8');
    assert(text.includes('Nombre;Email;Empresa'), 'encabezado incorrecto');
    assert(text.includes('participante@demo.com'), 'no aparece el inscripto');
    assert(
      (res.headers.get('content-disposition') ?? '').includes('.csv'),
      'falta Content-Disposition',
    );
  });

  await check('Export XLSX de inscriptos (archivo Excel válido)', async () => {
    const res = await api('GET', `/api/events/${state.eventId}/registrations/export?format=xlsx`, {
      token: state.orgToken,
    });
    expectStatus(res, 200);
    assert(res.raw.subarray(0, 2).toString() === 'PK', 'no es un archivo XLSX (zip)');
  });

  await check('Participante no puede descargar inscriptos -> 403', async () => {
    const res = await api('GET', `/api/events/${state.eventId}/registrations/export`, {
      token: state.partToken,
    });
    expectStatus(res, 403);
  });

  await check('Subida de avatar (local) y rechazo de formato inválido', async () => {
    // PNG de 1x1 píxel
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
      'base64',
    );
    const form = new FormData();
    form.append('image', new Blob([png], { type: 'image/png' }), 'avatar.png');
    const ok = await api('POST', '/api/users/me/avatar', { token: state.smokeToken, form });
    expectStatus(ok, 200);
    state.avatarUrl = (ok.body as Json).avatarUrl;
    assert(String(state.avatarUrl).includes('/uploads/avatars/'), 'avatarUrl inesperada');

    const badForm = new FormData();
    badForm.append('image', new Blob(['hola'], { type: 'text/plain' }), 'nota.txt');
    const bad = await api('POST', '/api/users/me/avatar', {
      token: state.smokeToken,
      form: badForm,
    });
    expectStatus(bad, 400);
  });

  await check('Perfil: se puede borrar el rubro sin tocar el resto', async () => {
    const res = await api('PUT', '/api/users/me', {
      token: state.smokeToken,
      body: { industry: '' },
    });
    expectStatus(res, 200);
    const body = res.body as Json;
    assert(body.industry === undefined, `el rubro sigue siendo ${body.industry}`);
    assert(body.company === 'Smoke SA', 'se borró la empresa');
  });

  await check('Ruta inexistente -> 404 con formato de error estándar', async () => {
    const res = await api('GET', '/api/no-existe');
    expectStatus(res, 404);
    assert((res.body as Json).error.code === 'ROUTE_NOT_FOUND', 'formato de error incorrecto');
  });

  await check('ID inválido -> 400', async () => {
    expectStatus(await api('GET', '/api/events/123'), 400);
  });

  await check('Error 500 provocado se responde sin romper el servidor', async () => {
    const res = await api('GET', '/api/debug/error');
    expectStatus(res, 500);
    assert((res.body as Json).error.code === 'INTERNAL_ERROR', 'código esperado INTERNAL_ERROR');
  });

  await check('POST /api/logs/client registra un error del frontend (204)', async () => {
    const res = await api('POST', '/api/logs/client', {
      body: { message: 'Error de prueba del smoke test', url: 'http://localhost:5173/test' },
    });
    expectStatus(res, 204);
  });

  return state;
}

// ---------------------------------------------------------------------------
// Arranque y limpieza
// ---------------------------------------------------------------------------
async function main() {
  console.log('\nIniciando MongoDB en memoria (la primera vez descarga el binario)...');
  const mongo = await MongoMemoryServer.create();

  // Variables de entorno de prueba (se setean ANTES de importar la app)
  process.env.NODE_ENV = 'test';
  process.env.MONGODB_URI = mongo.getUri('networking_smoke');
  process.env.JWT_SECRET = 'smoke-test-secret-solo-para-pruebas-1234';
  process.env.JWT_EXPIRES_IN = '1h';
  process.env.STORAGE_DRIVER = 'local';
  process.env.PUBLIC_BASE_URL = 'http://localhost:4000';
  process.env.CORS_ORIGIN = 'http://localhost:5173';

  // Imports dinámicos: así leen las variables de arriba
  const { connectDB, disconnectDB } = await import('../config/db');
  const { app } = await import('../app');
  const { seedDatabase } = await import('../seed/seedDatabase');
  const { storage } = await import('../services/storage');

  let server: Server | undefined;
  try {
    await connectDB();
    const seed = await seedDatabase({ reset: true });
    console.log('Seed cargado:', JSON.stringify(seed.counts));

    server = app.listen(0);
    await new Promise((resolve) => server?.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    console.log(`API de prueba en ${baseUrl}\n`);

    const state = await run();
    if (state.avatarUrl) await storage.delete(String(state.avatarUrl)); // limpiamos la imagen de prueba
  } finally {
    server?.close();
    await disconnectDB();
    await mongo.stop();
  }

  const failed = results.filter((result) => !result.ok);
  console.log(`\nResultado: ${results.length - failed.length}/${results.length} pruebas OK`);
  if (failed.length > 0) {
    console.log('Fallaron:');
    failed.forEach((result) => console.log(`  - ${result.name}: ${result.detail}`));
  }
  setTimeout(() => process.exit(failed.length > 0 ? 1 : 0), 300);
}

main().catch((error: Error) => {
  console.error('Error ejecutando el smoke test:', error);
  process.exit(1);
});
