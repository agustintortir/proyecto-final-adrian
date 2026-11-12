import { z } from 'zod';
import { objectIdSchema } from '../../utils/validation';

// Campos SIN valores por defecto (en zod 4 un .default() se aplica incluso dentro de .partial()
// y al editar borraría la descripción/orador/sala). Los defaults van solo en el esquema de alta.
const agendaFields = {
  title: z.string().trim().min(3, 'El título debe tener al menos 3 caracteres').max(150),
  description: z.string().trim().max(1000),
  speaker: z.string().trim().max(100),
  room: z.string().trim().max(100),
  startTime: z.coerce.date({ error: 'Hora de inicio inválida' }),
  endTime: z.coerce.date({ error: 'Hora de fin inválida' }),
};

const endAfterStart = {
  message: 'La hora de fin debe ser posterior a la hora de inicio',
  path: ['endTime'],
};

export const createAgendaItemSchema = z
  .object({
    ...agendaFields,
    description: agendaFields.description.default(''),
    speaker: agendaFields.speaker.default(''),
    room: agendaFields.room.default(''),
  })
  .refine((data) => data.endTime > data.startTime, endAfterStart);

export const updateAgendaItemSchema = z
  .object(agendaFields)
  .partial()
  .refine(
    (data) => !data.startTime || !data.endTime || data.endTime > data.startTime,
    endAfterStart,
  );

export const itemParamsSchema = z.object({ itemId: objectIdSchema });

export type CreateAgendaItemInput = z.infer<typeof createAgendaItemSchema>;
export type UpdateAgendaItemInput = z.infer<typeof updateAgendaItemSchema>;
