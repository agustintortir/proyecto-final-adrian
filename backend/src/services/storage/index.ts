import { env } from '../../config/env';
import { LocalStorageService } from './LocalStorageService';
import { S3StorageService } from './S3StorageService';
import type { StorageService } from './StorageService';

/**
 * Instancia única del servicio de archivos, elegida según STORAGE_DRIVER (local | s3).
 * Uso en un service:  const url = await storage.upload(file, 'avatars');
 */
export const storage: StorageService =
  env.STORAGE_DRIVER === 's3' ? new S3StorageService() : new LocalStorageService();

export type { StorageService, UploadedFile } from './StorageService';
