/**
 * Error "de dominio": un error esperado que sabemos explicar al usuario.
 * Lleva el código HTTP (statusCode) y un código corto (code) para el frontend.
 *
 * Ejemplo: throw new AppError('No quedan cupos', 409, 'EVENT_FULL');
 *
 * El middleware errorHandler lo convierte en la respuesta:
 *   { "error": { "message": "No quedan cupos", "code": "EVENT_FULL" } }
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, statusCode = 500, code = 'INTERNAL_ERROR', details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

// Atajos para los errores más comunes (más legibles en los services).
export const badRequest = (message: string, code = 'BAD_REQUEST', details?: unknown) =>
  new AppError(message, 400, code, details);

export const unauthorized = (message = 'No autenticado', code = 'UNAUTHORIZED') =>
  new AppError(message, 401, code);

export const forbidden = (
  message = 'No tenés permisos para realizar esta acción',
  code = 'FORBIDDEN',
) => new AppError(message, 403, code);

export const notFound = (message = 'Recurso no encontrado', code = 'NOT_FOUND') =>
  new AppError(message, 404, code);

export const conflict = (message: string, code = 'CONFLICT') => new AppError(message, 409, code);
