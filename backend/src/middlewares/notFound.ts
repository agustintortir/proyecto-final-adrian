import type { RequestHandler } from 'express';
import { notFound } from '../utils/AppError';

/** Si ninguna ruta respondió, devolvemos 404 con el formato de error estándar. */
export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(notFound(`No existe la ruta ${req.method} ${req.originalUrl}`, 'ROUTE_NOT_FOUND'));
};
