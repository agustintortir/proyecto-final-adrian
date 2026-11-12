/**
 * PLAN C para la demo: levanta el backend con una MongoDB EN MEMORIA
 * (no necesita Atlas, Docker ni MongoDB instalado) y carga el seed automáticamente.
 *
 *   npm run dev:memory   (desde backend/)   o   npm run dev:memory (desde la raíz)
 *
 * Los datos se pierden al cerrar el proceso. La primera vez descarga el binario de MongoDB
 * (~600 MB en Windows), así que conviene correrlo al menos una vez ANTES del día de la defensa.
 */
import { MongoMemoryServer } from 'mongodb-memory-server-core';

async function main() {
  console.log('Iniciando MongoDB en memoria (la primera vez descarga el binario, puede tardar)...');
  const mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('networking');
  // Si no hay .env, usamos un secreto de desarrollo para que igual arranque
  process.env.JWT_SECRET ??= 'secreto-solo-para-desarrollo-en-memoria';

  const { connectDB } = await import('../config/db');
  const { seedDatabase } = await import('../seed/seedDatabase');
  await connectDB();
  await seedDatabase({ reset: true });
  console.log('Seed cargado. Usuarios: organizador@demo.com / participante@demo.com (Demo1234!)');

  // Importar index.ts arranca el servidor HTTP (reutiliza la conexión ya abierta)
  await import('../index');

  const stop = async () => {
    await mongo.stop();
    process.exit(0);
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}

main().catch((error: Error) => {
  console.error('No se pudo iniciar el modo en memoria:', error.message);
  process.exit(1);
});
