import { z } from 'zod';
import { INDUSTRIES, INTERESTS } from '../../constants/catalogs';
import { emptyToUndefined, optionalText, paginationSchema } from '../../utils/validation';

export const updateMeSchema = z.object({
  name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(100).optional(),
  company: optionalText(100),
  position: optionalText(100),
  // "" = borrar el rubro (el usuario limpió el campo en el formulario)
  industry: z.union([z.enum(INDUSTRIES), z.literal('')]).optional(),
  interests: z.array(z.enum(INTERESTS)).max(10, 'Elegí como máximo 10 intereses').optional(),
  bio: optionalText(500),
  linkedinUrl: z
    .union([z.literal(''), z.string().trim().url('La URL de LinkedIn no es válida')])
    .optional(),
});

export const directoryQuerySchema = paginationSchema.extend({
  search: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
  industry: z.preprocess(emptyToUndefined, z.enum(INDUSTRIES).optional()),
  interest: z.preprocess(emptyToUndefined, z.enum(INTERESTS).optional()),
});

export type UpdateMeInput = z.infer<typeof updateMeSchema>;
export type DirectoryQuery = z.infer<typeof directoryQuerySchema>;
