import { z } from 'zod';

export const exportQuerySchema = z.object({
  format: z
    .enum(['csv', 'xlsx'], { errorMap: () => ({ message: 'El formato debe ser csv o xlsx' }) })
    .default('csv'),
});

export type ExportQuery = z.infer<typeof exportQuerySchema>;
