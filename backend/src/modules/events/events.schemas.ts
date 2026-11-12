import { z } from 'zod';
import { EVENT_TYPES } from '../../constants/catalogs';
import { emptyToUndefined, optionalDate, paginationSchema } from '../../utils/validation';

// Campos del evento SIN valores por defecto (los defaults se agregan solo al crear:
// en zod 4 un .default() se aplica incluso dentro de .partial(), y al editar pisaría datos).
const eventFields = {
  title: z.string().trim().min(3, 'El título debe tener al menos 3 caracteres').max(150),
  type: z.enum(EVENT_TYPES, { error: 'Tipo de evento inválido' }),
  description: z
    .string()
    .trim()
    .min(10, 'La descripción debe tener al menos 10 caracteres')
    .max(5000),
  location: z.string().trim().min(2, 'Indicá el lugar o el link del evento').max(200),
  isOnline: z.boolean(),
  startDate: z.coerce.date({ error: 'Fecha de inicio inválida' }),
  endDate: z.coerce.date({ error: 'Fecha de fin inválida' }),
  capacity: z.coerce.number().int().min(1, 'El cupo mínimo es 1').max(100000),
  tags: z.array(z.string().trim().min(1).max(40)).max(15, 'Máximo 15 etiquetas'),
};

const endAfterStart = {
  message: 'La fecha de fin debe ser posterior a la fecha de inicio',
  path: ['endDate'],
};

// Al crear se puede guardar como borrador o publicar directamente.
export const createEventSchema = z
  .object({
    ...eventFields,
    isOnline: eventFields.isOnline.default(false),
    tags: eventFields.tags.default([]),
    status: z.enum(['draft', 'published']).default('published'),
  })
  .refine((data) => data.endDate > data.startDate, endAfterStart);

// Al editar todos los campos son opcionales. Cancelar se hace con DELETE /events/:id.
export const updateEventSchema = z
  .object({ ...eventFields, status: z.enum(['draft', 'published', 'finished']) })
  .partial()
  .refine(
    (data) => !data.startDate || !data.endDate || data.endDate > data.startDate,
    endAfterStart,
  );

export const listEventsQuerySchema = paginationSchema.extend({
  type: z.preprocess(emptyToUndefined, z.enum(EVENT_TYPES).optional()),
  search: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
  from: optionalDate,
  to: optionalDate,
  // upcoming: próximos (por defecto) | past: ya realizados | all: todos
  when: z.enum(['upcoming', 'past', 'all']).default('upcoming'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
