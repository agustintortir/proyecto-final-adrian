import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import { env } from '../../config/env';
import { UPLOADS_DIR } from '../../config/paths';
import { logger } from '../../utils/logger';
import { extensionFor, type StorageService, type UploadedFile } from './StorageService';

/**
 * Guarda los archivos en el disco del servidor (carpeta backend/uploads).
 * Express los sirve como estáticos en http://localhost:4000/uploads/...
 * Ideal para desarrollo y para la demo sin AWS.
 * (En Render el disco es efímero: los archivos se pierden al redeployar -> usar S3 en producción.)
 */
export class LocalStorageService implements StorageService {
  async upload(file: UploadedFile, folder: string): Promise<string> {
    const fileName = `${randomUUID()}.${extensionFor(file.mimetype)}`;
    const targetDir = path.join(UPLOADS_DIR, folder);
    await fs.mkdir(targetDir, { recursive: true });
    await fs.writeFile(path.join(targetDir, fileName), file.buffer);
    return `${env.PUBLIC_BASE_URL}/uploads/${folder}/${fileName}`;
  }

  async delete(url: string): Promise<void> {
    const prefix = `${env.PUBLIC_BASE_URL}/uploads/`;
    if (!url.startsWith(prefix)) return; // no es un archivo nuestro (ej: imagen externa del seed)
    const relativePath = url.slice(prefix.length);
    const filePath = path.resolve(UPLOADS_DIR, relativePath);
    if (!filePath.startsWith(UPLOADS_DIR)) return; // seguridad: no salir de la carpeta uploads
    try {
      await fs.unlink(filePath);
    } catch (error) {
      logger.warn('No se pudo borrar el archivo local', { url, error: (error as Error).message });
    }
  }
}
