import dns from 'dns';
import mongoose from 'mongoose';
import { env } from './env';
import { logger } from '../utils/logger';

mongoose.set('strictQuery', true);

/** DNS públicos de respaldo (Google y Cloudflare). */
const FALLBACK_DNS_SERVERS = ['8.8.8.8', '1.1.1.1'];

/**
 * Las URIs de Atlas ("mongodb+srv://") necesitan resolver un registro DNS especial (SRV).
 * En algunas PCs con Windows (VPN, antivirus, ciertas redes) Node usa un servidor DNS que no
 * responde y la conexión falla con "querySrv ECONNREFUSED". En ese caso pasamos a usar
 * DNS públicos. Si el DNS del sistema funciona, no se cambia nada.
 */
async function ensureSrvDnsWorks(uri: string): Promise<void> {
  const match = uri.match(/^mongodb\+srv:\/\/(?:[^@/]*@)?([^/?]+)/);
  if (!match) return; // URI local o de Docker (mongodb://): no usa SRV
  const srvName = `_mongodb._tcp.${match[1]}`;
  try {
    await dns.promises.resolveSrv(srvName);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    logger.warn(
      `El DNS del sistema no resolvió ${srvName} (${code}). Se usan DNS públicos ${FALLBACK_DNS_SERVERS.join(', ')}`,
    );
    dns.setServers(FALLBACK_DNS_SERVERS);
  }
}

/**
 * Conecta a MongoDB usando MONGODB_URI (Atlas, Docker o local: solo cambia la URI).
 * Si falla, muestra pistas de los problemas más comunes.
 */
export async function connectDB(uri: string = env.MONGODB_URI): Promise<void> {
  try {
    await ensureSrvDnsWorks(uri);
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
        'Si el error dice "querySrv": es un problema de DNS de la red; probá con otra red o con el hotspot del celular.',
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
