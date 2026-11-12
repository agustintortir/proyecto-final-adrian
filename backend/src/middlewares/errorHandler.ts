import type { ErrorRequestHandler } from 'express';
import mongoose from 'mongoose';
import { MulterError } from 'multer';
import { ZodError } from 'zod';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';
import { env } from '../config/env';

/** Mensajes amigables para errores de "clave duplicada" (índices únicos de MongoDB). */
const DUPLICATE_KEY_MESSAGES: Record<string, string> = {
  email: 'Ya existe una cuenta registrada con ese email',
  pairKey: 'Ya existe una solicitud de conexión entre ustedes',
  'user,event': 'Ya estás inscripto en este evento',
};

interface MongoDuplicateKeyError {
  code: number;
  keyPattern?: Record<string, unknown>;
}

const isDuplicateKeyError = (err: unknown): err is MongoDuplicateKeyError =>
  typeof err === 'object' && err !== null && (err as { code?: unknown }).code === 11000;

/**
 * Traduce CUALQUIER error a un AppError con código HTTP y mensaje claro en español.
 */
function normalizeError(err: unknown): AppError {
  if (err instanceof AppError) return err;

  // Errores de validación de Zod (datos del request inválidos)
  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.map(String).join('.'),
      message: issue.message,
    }));
    const first = details[0];
    const message = first ? `Datos inválidos: ${first.message}` : 'Datos inválidos';
    return new AppError(message, 400, 'VALIDATION_ERROR', details);
  }

  // Validación de Mongoose (reglas del schema)
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return new AppError(
      `Datos inválidos: ${details[0]?.message ?? 'revisá los campos'}`,
      400,
      'VALIDATION_ERROR',
      details,
    );
  }

  // ID con formato inválido (ej: /events/123)
  if (err instanceof mongoose.Error.CastError) {
    return new AppError(`Valor inválido para "${err.path}"`, 400, 'INVALID_ID');
  }

  // Índice único violado (email repetido, inscripción duplicada, etc.)
  if (isDuplicateKeyError(err)) {
    const key = Object.keys(err.keyPattern ?? {}).join(',');
    const message = DUPLICATE_KEY_MESSAGES[key] ?? 'El registro ya existe';
    return new AppError(message, 409, 'DUPLICATE_KEY');
  }

  // JWT vencido o inválido
  if (err instanceof jwt.TokenExpiredError) {
    return new AppError('Tu sesión expiró. Iniciá sesión nuevamente.', 401, 'TOKEN_EXPIRED');
  }
  if (err instanceof jwt.JsonWebTokenError) {
    return new AppError(
      'Token de sesión inválido. Iniciá sesión nuevamente.',
      401,
      'INVALID_TOKEN',
    );
  }

  // Errores de subida de archivos
  if (err instanceof MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return new AppError('La imagen no puede superar los 2 MB', 400, 'FILE_TOO_LARGE');
    }
    return new AppError(`Error al subir el archivo: ${err.message}`, 400, 'UPLOAD_ERROR');
  }

  // JSON mal formado en el body
  const bodyParserType = (err as { type?: string } | null)?.type;
  if (bodyParserType === 'entity.parse.failed') {
    return new AppError('El cuerpo de la petición no es un JSON válido', 400, 'INVALID_JSON');
  }
  if (bodyParserType === 'entity.too.large') {
    return new AppError('La petición es demasiado grande', 413, 'PAYLOAD_TOO_LARGE');
  }

  // Cualquier otro error: es un bug o una falla de infraestructura -> 500
  return new AppError(
    'Ocurrió un error inesperado. Intentá nuevamente más tarde.',
    500,
    'INTERNAL_ERROR',
  );
}

/**
 * Middleware GLOBAL de errores (Express lo reconoce porque tiene 4 parámetros).
 * - Loguea: 5xx como "error" (van a error.log con stack), 4xx como "warn" (van a combined.log).
 * - Responde SIEMPRE con la forma { error: { message, code, details? } }.
 * - En producción nunca envía el stack al cliente.
 */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const appError = normalizeError(err);
  const original = err instanceof Error ? err : new Error(String(err));

  const logMeta = {
    method: req.method,
    url: req.originalUrl,
    statusCode: appError.statusCode,
    code: appError.code,
    userId: req.user?.id ?? null,
    ip: req.ip,
  };

  if (appError.statusCode >= 500) {
    logger.error(original.message, { ...logMeta, stack: original.stack });
  } else {
    logger.warn(`${appError.statusCode} ${appError.code}: ${appError.message}`, logMeta);
  }

  // En desarrollo, para errores 500 mostramos el detalle técnico (ayuda a depurar).
  const details =
    appError.statusCode >= 500 && env.isDevelopment
      ? { originalMessage: original.message, stack: original.stack }
      : appError.details;

  res.status(appError.statusCode).json({
    error: {
      message: appError.message,
      code: appError.code,
      ...(details !== undefined ? { details } : {}),
    },
  });
};
