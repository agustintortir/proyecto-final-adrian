import multer from 'multer';
import { badRequest } from '../utils/AppError';

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

/**
 * Middleware de subida de UNA imagen en el campo "image" (multipart/form-data).
 * Se guarda en memoria (req.file.buffer) y después el StorageService la sube a S3 o a disco.
 */
export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_SIZE_BYTES, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      callback(null, true);
    } else {
      callback(
        badRequest('Formato no permitido. Usá una imagen JPG, PNG o WEBP', 'INVALID_FILE_TYPE'),
      );
    }
  },
}).single('image');
