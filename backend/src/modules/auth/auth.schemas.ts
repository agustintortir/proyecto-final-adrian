import { z } from 'zod';
import { INDUSTRIES, INTERESTS, USER_ROLES } from '../../constants/catalogs';
import { emptyToUndefined } from '../../utils/validation';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(100),
  email: z.string().trim().toLowerCase().email('El email no es válido'),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(72, 'La contraseña no puede superar los 72 caracteres'),
  role: z.enum(USER_ROLES, {
    errorMap: () => ({ message: 'El rol debe ser organizer o participant' }),
  }),
  company: z.string().trim().max(100).default(''),
  position: z.string().trim().max(100).default(''),
  industry: z.preprocess(emptyToUndefined, z.enum(INDUSTRIES).optional()),
  interests: z.array(z.enum(INTERESTS)).max(10, 'Elegí como máximo 10 intereses').default([]),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('El email no es válido'),
  password: z.string().min(1, 'La contraseña es obligatoria'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
