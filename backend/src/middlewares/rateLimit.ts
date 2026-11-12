import rateLimit from 'express-rate-limit';
import { AppError } from '../utils/AppError';

const tooManyRequests = (message: string) => new AppError(message, 429, 'TOO_MANY_REQUESTS');

/** Limita intentos de login/registro por IP (protege contra fuerza bruta). */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(tooManyRequests('Demasiados intentos. Esperá unos minutos y volvé a intentar.')),
});

/** Limita los reportes de errores del frontend (evita que llenen el disco de logs). */
export const clientLogLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, _res, next) => next(tooManyRequests('Demasiados reportes de error')),
});
