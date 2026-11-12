import { z } from 'zod';
import { emptyToUndefined, objectIdSchema } from '../../utils/validation';

export const suggestionsQuerySchema = z.object({
  // Si viene, sugiere solo entre los inscriptos de ese evento
  eventId: z.preprocess(emptyToUndefined, objectIdSchema.optional()),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type SuggestionsQuery = z.infer<typeof suggestionsQuerySchema>;
