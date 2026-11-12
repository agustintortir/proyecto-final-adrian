import dotenv from 'dotenv';
import { z } from 'zod';
import { ENV_FILE } from './paths';

/**
 * Lee y VALIDA las variables de entorno al arrancar.
 * Si falta algo obligatorio, el servidor NO arranca y explica en español qué falta.
 * Así evitamos errores raros más adelante (ej: "secretOrPrivateKey must have a value").
 */
dotenv.config({ path: ENV_FILE });

// Una variable vacía en el .env (ej: "AWS_REGION=") la tratamos como "no definida".
const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const optionalString = z.preprocess(emptyToUndefined, z.string().optional());

const envSchema = z
  .object({
    NODE_ENV: z.preprocess(
      emptyToUndefined,
      z.enum(['development', 'production', 'test']).default('development'),
    ),
    PORT: z.preprocess(emptyToUndefined, z.coerce.number().int().nonnegative().default(4000)),
    MONGODB_URI: z.preprocess(
      emptyToUndefined,
      z
        .string({ required_error: 'Falta MONGODB_URI (cadena de conexión a MongoDB)' })
        .regex(/^mongodb(\+srv)?:\/\//, 'MONGODB_URI debe empezar con mongodb:// o mongodb+srv://'),
    ),
    JWT_SECRET: z.preprocess(
      emptyToUndefined,
      z
        .string({ required_error: 'Falta JWT_SECRET (clave secreta para firmar los tokens)' })
        .min(16, 'JWT_SECRET debe tener al menos 16 caracteres'),
    ),
    JWT_EXPIRES_IN: z.preprocess(emptyToUndefined, z.string().default('1d')),
    CORS_ORIGIN: z.preprocess(emptyToUndefined, z.string().default('http://localhost:5173')),
    LOG_LEVEL: z.preprocess(
      emptyToUndefined,
      z.enum(['error', 'warn', 'info', 'http', 'verbose', 'debug', 'silly']).default('info'),
    ),
    STORAGE_DRIVER: z.preprocess(emptyToUndefined, z.enum(['local', 's3']).default('local')),
    AWS_REGION: optionalString,
    AWS_ACCESS_KEY_ID: optionalString,
    AWS_SECRET_ACCESS_KEY: optionalString,
    AWS_S3_BUCKET: optionalString,
    PUBLIC_BASE_URL: z.preprocess(
      emptyToUndefined,
      z.string().url('PUBLIC_BASE_URL debe ser una URL').default('http://localhost:4000'),
    ),
  })
  .superRefine((data, ctx) => {
    // Si se eligió S3, las credenciales de AWS pasan a ser obligatorias.
    if (data.STORAGE_DRIVER !== 's3') return;
    const required = [
      'AWS_REGION',
      'AWS_ACCESS_KEY_ID',
      'AWS_SECRET_ACCESS_KEY',
      'AWS_S3_BUCKET',
    ] as const;
    for (const key of required) {
      if (!data[key]) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: `Falta ${key} (obligatoria cuando STORAGE_DRIVER=s3)`,
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const problems = parsed.error.issues.map((issue) => `   - ${issue.message}`);
  console.error(
    [
      '',
      '==============================================================',
      ' [ERROR] Configuración inválida: no se puede iniciar el backend',
      '==============================================================',
      ...problems,
      '',
      ' Solución: copiá backend/.env.example a backend/.env y completá los valores.',
      '   PowerShell (dentro de backend):  Copy-Item .env.example .env',
      '',
    ].join('\n'),
  );
  process.exit(1);
}

const data = parsed.data;

export const env = {
  ...data,
  PUBLIC_BASE_URL: data.PUBLIC_BASE_URL.replace(/\/+$/, ''),
  /** Lista de orígenes permitidos por CORS (se pueden pasar varios separados por coma). */
  CORS_ORIGINS: data.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  isProduction: data.NODE_ENV === 'production',
  isDevelopment: data.NODE_ENV === 'development',
};
