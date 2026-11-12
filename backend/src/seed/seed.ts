import { connectDB, disconnectDB } from '../config/db';
import { logger } from '../utils/logger';
import {
  DEMO_CREDENTIALS,
  DEMO_ORGANIZER_EMAIL,
  DEMO_PARTICIPANT_EMAIL,
  DEMO_PASSWORD,
  seedDatabase,
} from './seedDatabase';

/**
 * Script de línea de comandos del seed.
 *   npm run seed          -> carga los datos si la base está vacía (no duplica)
 *   npm run seed:reset    -> BORRA todo y vuelve a cargar los datos de demo
 */
async function main() {
  const reset = process.argv.includes('--reset');
  await connectDB();

  try {
    const result = await seedDatabase({ reset });

    if (!result.created) {
      console.log('\nLa base ya tenía datos de demo: no se duplicó nada.');
      console.log('Si querés empezar de cero, ejecutá:  npm run seed:reset\n');
    } else {
      console.log(`\nSeed completado${reset ? ' (base reiniciada)' : ''}. Registros creados:`);
      console.table(result.counts);
    }

    console.log(`Credenciales de prueba (todas con la contraseña ${DEMO_PASSWORD}):`);
    console.table(DEMO_CREDENTIALS);
    console.log(`Cuentas principales para la demo:`);
    console.log(`  Organizador:  ${DEMO_ORGANIZER_EMAIL}  /  ${DEMO_PASSWORD}`);
    console.log(`  Participante: ${DEMO_PARTICIPANT_EMAIL}  /  ${DEMO_PASSWORD}\n`);
  } finally {
    await disconnectDB();
  }
}

main()
  .then(() => process.exit(0))
  .catch((error: Error) => {
    logger.error(`Falló el seed: ${error.message}`, { stack: error.stack });
    setTimeout(() => process.exit(1), 500);
  });
