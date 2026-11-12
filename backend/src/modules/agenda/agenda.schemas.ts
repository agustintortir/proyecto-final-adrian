import { z } from 'zod';
import { objectIdSchema } from '../../utils/validation';

const agendaFields = {
  title: z.string().trim().min(3, 'El título debe tener al menos 3 caracteres').max(150),
  description: z.string().trim().max(1000).default(''),
  speaker: z.string().trim().max(100).default(''),
  room: z.string().trim().max(100).default(''),
  startTime: z.coerce.date({ errorMap: () => ({ message: 'Hora de inicio inválida' }) }),
  endTime: z.coerce.date({ errorMap: () => ({ message: 'Hora de fin inválida' }) }),
};

const endAfterStart = {
  message: 'La hora de fin debe ser posterior a la hora de inicio',
  path: ['endTime'],
};

export const createAgendaItemSchema = z
  .object(agendaFields)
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
