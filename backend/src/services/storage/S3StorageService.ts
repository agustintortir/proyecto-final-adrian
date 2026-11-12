import { randomUUID } from 'crypto';
import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { env } from '../../config/env';
import { logger } from '../../utils/logger';
import { extensionFor, type StorageService, type UploadedFile } from './StorageService';

/**
 * Sube los archivos a un bucket de AWS S3.
 * Requiere STORAGE_DRIVER=s3 y las variables AWS_* (ver docs/GUIA_INSTALACION.md).
 * Las imágenes se leen por URL pública: el bucket debe tener una política de lectura
 * pública para las carpetas avatars/ y covers/.
 */
export class S3StorageService implements StorageService {
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly baseUrl: string;

  constructor() {
    // env.ts ya validó que estas variables existan cuando STORAGE_DRIVER=s3
    const region = env.AWS_REGION as string;
    this.bucket = env.AWS_S3_BUCKET as string;
    this.client = new S3Client({
      region,
      credentials: {
        accessKeyId: env.AWS_ACCESS_KEY_ID as string,
        secretAccessKey: env.AWS_SECRET_ACCESS_KEY as string,
      },
    });
    this.baseUrl = `https://${this.bucket}.s3.${region}.amazonaws.com`;
  }

  async upload(file: UploadedFile, folder: string): Promise<string> {
    const key = `${folder}/${randomUUID()}.${extensionFor(file.mimetype)}`;
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      }),
    );
    return `${this.baseUrl}/${key}`;
  }

  async delete(url: string): Promise<void> {
    if (!url.startsWith(`${this.baseUrl}/`)) return;
    const key = url.slice(this.baseUrl.length + 1);
    try {
      await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
    } catch (error) {
      logger.warn('No se pudo borrar el archivo de S3', { url, error: (error as Error).message });
    }
  }
}
