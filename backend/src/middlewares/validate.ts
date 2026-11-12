import type { RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';

interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

/**
 * Valida body / query / params con esquemas de Zod ANTES de llegar al controller.
 * - Si los datos son válidos, los reemplaza por la versión "limpia" (con trim, defaults, tipos convertidos).
 * - Si no, pasa el ZodError al errorHandler, que responde 400 con el detalle por campo.
 *
 * Uso: router.post('/events', validate({ body: createEventSchema }), controller.create)
 */
export const validate =
  (schemas: ValidationSchemas): RequestHandler =>
  (req, _res, next) => {
    try {
      if (schemas.params) req.params = schemas.params.parse(req.params);
      if (schemas.query) req.query = schemas.query.parse(req.query);
      if (schemas.body) req.body = schemas.body.parse(req.body);
      next();
    } catch (error) {
      next(error);
    }
  };
