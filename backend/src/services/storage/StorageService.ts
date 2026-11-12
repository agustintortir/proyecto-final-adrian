/** Archivo recibido por multer (en memoria). */
export interface UploadedFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

/**
 * Contrato común para guardar archivos. Hay dos implementaciones:
 *  - LocalStorageService: guarda en backend/uploads y lo sirve en /uploads (por defecto).
 *  - S3StorageService: sube a un bucket de AWS S3.
 * El resto del código usa solo esta interfaz, sin saber cuál está activa (se elige con STORAGE_DRIVER).
 */
export interface StorageService {
  /** Guarda el archivo dentro de "folder" y devuelve su URL pública. */
  upload(file: UploadedFile, folder: string): Promise<string>;
  /** Borra un archivo a partir de su URL. Nunca lanza error (solo lo loguea). */
  delete(url: string): Promise<void>;
}

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export const extensionFor = (mimetype: string) => EXTENSIONS[mimetype] ?? 'bin';
