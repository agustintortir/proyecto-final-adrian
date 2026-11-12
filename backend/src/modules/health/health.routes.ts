import { Router } from 'express';
import { isDBConnected } from '../../config/db';
import { env } from '../../config/env';

const router = Router();

/**
 * GET /api/health -> estado del servidor y de la base.
 * Lo usa Render para saber si el servicio está vivo, y sirve para verificar la instalación.
 */
router.get('/health', (_req, res) => {
  const connected = isDBConnected();
  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'degraded',
    db: connected ? 'connected' : 'disconnected',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

/**
 * GET /api/debug/error -> provoca un error 500 A PROPÓSITO (solo fuera de producción).
 * Sirve para mostrar en la defensa cómo se registra un error en logs/error-*.log
 */
if (!env.isProduction) {
  router.get('/debug/error', () => {
    throw new Error('Error de prueba provocado a propósito para demostrar el logueo de errores');
  });
}

export default router;
