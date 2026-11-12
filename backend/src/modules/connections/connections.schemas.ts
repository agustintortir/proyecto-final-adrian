import { z } from 'zod';
import { CONNECTION_STATUSES } from '../../constants/catalogs';
import { emptyToUndefined, objectIdSchema } from '../../utils/validation';

export const createConnectionSchema = z.object({
  recipientId: objectIdSchema,
  message: z.string().trim().max(500, 'El mensaje no puede superar los 500 caracteres').default(''),
  eventId: z.preprocess(emptyToUndefined, objectIdSchema.optional()),
});

export const listConnectionsQuerySchema = z.object({
  status: z.preprocess(emptyToUndefined, z.enum(CONNECTION_STATUSES).optional()),
  // received: me las enviaron | sent: las envié yo | all: ambas
  direction: z.enum(['received', 'sent', 'all']).default('all'),
});

export const respondConnectionSchema = z.object({
  status: z.enum(['accepted', 'rejected'], {
    errorMap: () => ({ message: 'El estado debe ser accepted o rejected' }),
  }),
});

export type CreateConnectionInput = z.infer<typeof createConnectionSchema>;
export type ListConnectionsQuery = z.infer<typeof listConnectionsQuerySchema>;
export type RespondConnectionInput = z.infer<typeof respondConnectionSchema>;
