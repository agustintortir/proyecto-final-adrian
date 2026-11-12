import type { Request } from 'express';
import morgan from 'morgan';
import { logger } from '../utils/logger';

/**
 * Logs HTTP con morgan (una línea por request: método, URL, status, tiempo),
 * redirigidos a winston para que queden en combined.log.
 */
export const httpLogger = morgan(':method :url :status :res[content-length] - :response-time ms', {
  stream: { write: (line) => logger.info(line.trim(), { type: 'http' }) },
  // El health check lo llama Render cada pocos segundos: no lo logueamos.
  skip: (req) => (req as Request).originalUrl === '/api/health',
});
