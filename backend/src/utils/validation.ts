import { z } from 'zod';

/**
 * Piezas de validación (zod) reutilizadas por varios módulos.
 */

// Mensajes de error genéricos de zod en español (ej: "Entrada inválida: se esperaba número").
// Los mensajes propios que escribimos en cada esquema tienen prioridad.
z.config(z.locales.es());

/** Convierte "" en undefined: un campo de formulario vacío = "no enviado". */
export const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

/** ID de MongoDB (24 caracteres hexadecimales). */
export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'El ID no es válido');

/** Para rutas tipo /recurso/:id */
export const idParamsSchema = z.object({ id: objectIdSchema });

/** Parámetros de paginación (?page=1&limit=12). */
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

/** Texto opcional con trim y largo máximo. */
export const optionalText = (max: number) => z.string().trim().max(max).optional();

/** Fecha opcional en query string (acepta "" como vacío). */
export const optionalDate = z.preprocess(emptyToUndefined, z.coerce.date().optional());
