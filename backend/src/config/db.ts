import mongoose from 'mongoose';
import { env } from './env';
import { logger } from '../utils/logger';

mongoose.set('strictQuery', true);

/**
 * Conecta a MongoDB usando MONGODB_URI (Atlas, Docker o local: solo cambia la URI).
 * Si falla, muestra pistas de los problemas más comunes.
 */
export async function connectDB(uri: string = env.MONGODB_URI): Promise<void> {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    const { host, name } = mongoose.connection;
    logger.info(`MongoDB conectado (host: ${host}, base: ${name})`);
  } catch (error) {
    logger.error('No se pudo conectar a MongoDB', {
      error: error instanceof Error ? error.message : String(error),
      hints: [
        'Revisá MONGODB_URI en backend/.env (usuario, contraseña y nombre del cluster).',
        'Atlas: agregá tu IP (o 0.0.0.0/0) en Network Access.',
        'Si la contraseña tiene caracteres especiales (@ : / ? #), codificalos (URL-encode).',
        'Algunas redes (ej: facultad) bloquean el puerto 27017: probá con otra red o con Mongo local.',
      ],
    });
    throw error;
  }
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
}

/** true si la conexión con la base está activa (se usa en /api/health). */
export const isDBConnected = () => mongoose.connection.readyState === 1;
