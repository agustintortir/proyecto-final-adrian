import { env } from './config/env'; // primero: valida las variables de entorno
import { connectDB, disconnectDB } from './config/db';
import { logger } from './utils/logger';
import { app } from './app';

/**
 * Punto de entrada del backend: conecta a MongoDB y levanta el servidor HTTP.
 */

/** Espera un instante para que winston termine de escribir los archivos y sale. */
function exitAfterFlush(code: number) {
  setTimeout(() => process.exit(code), 500);
}

// Errores que se escaparon de todo try/catch: se loguean y el proceso termina de forma controlada
// (seguir corriendo en un estado desconocido es peor; Render/nodemon lo vuelven a levantar).
process.on('unhandledRejection', (reason) => {
  const error = reason instanceof Error ? reason : new Error(String(reason));
  logger.error(`unhandledRejection: ${error.message}`, { stack: error.stack });
  exitAfterFlush(1);
});

process.on('uncaughtException', (error) => {
  logger.error(`uncaughtException: ${error.message}`, { stack: error.stack });
  exitAfterFlush(1);
});

async function main() {
  await connectDB();

  const server = app.listen(env.PORT, () => {
    logger.info(`API escuchando en http://localhost:${env.PORT}/api (entorno: ${env.NODE_ENV})`);
  });

  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      logger.error(
        `El puerto ${env.PORT} ya está en uso. Cerrá el otro proceso o cambiá PORT en backend/.env`,
      );
    } else {
      logger.error(`Error del servidor HTTP: ${error.message}`, { stack: error.stack });
    }
    exitAfterFlush(1);
  });

  // Apagado prolijo (Ctrl+C o Render reiniciando el servicio)
  const shutdown = (signal: string) => {
    logger.info(`Recibida señal ${signal}: cerrando servidor...`);
    server.close(async () => {
      await disconnectDB();
      exitAfterFlush(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((error: Error) => {
  logger.error(`No se pudo iniciar el servidor: ${error.message}`, { stack: error.stack });
  exitAfterFlush(1);
});
