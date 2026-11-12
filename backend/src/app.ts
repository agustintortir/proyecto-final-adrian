import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { UPLOADS_DIR } from './config/paths';
import { httpLogger } from './middlewares/httpLogger';
import { notFoundHandler } from './middlewares/notFound';
import { errorHandler } from './middlewares/errorHandler';
import { apiRouter } from './routes';

/**
 * Arma la aplicación Express. El ORDEN de los middlewares importa:
 *  1. seguridad (helmet, cors)  2. parseo del body  3. log HTTP
 *  4. archivos estáticos        5. rutas de la API
 *  6. 404 (si nadie respondió)  7. manejador global de errores (siempre al final)
 */
export const app = express();

// Render (y otros hostings) ponen un proxy adelante: necesario para la IP real en rate-limit/logs
app.set('trust proxy', 1);

app.use(
  helmet({
    // Permite que el frontend (otro dominio) muestre las imágenes servidas en /uploads
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);
app.use(
  cors({
    origin: env.CORS_ORIGINS.includes('*') ? true : env.CORS_ORIGINS,
    // Para que el front pueda leer el nombre del archivo en las descargas CSV/Excel
    exposedHeaders: ['Content-Disposition'],
  }),
);
app.use(express.json({ limit: '100kb' }));
app.use(httpLogger);

// Imágenes subidas con STORAGE_DRIVER=local
app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));

app.get('/', (_req, res) => {
  res.json({ name: 'NetworkingHub API', health: '/api/health' });
});

app.use('/api', apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);
