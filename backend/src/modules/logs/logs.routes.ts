import { Router } from 'express';
import { z } from 'zod';
import { optionalAuthenticate } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { clientLogLimiter } from '../../middlewares/rateLimit';
import { logger } from '../../utils/logger';

const router = Router();

const clientLogSchema = z.object({
  message: z.string().max(2000),
  stack: z.string().max(10000).optional(),
  componentStack: z.string().max(10000).optional(),
  url: z.string().max(500).optional(),
  userAgent: z.string().max(500).optional(),
});

/**
 * POST /api/logs/client
 * El frontend reporta errores no controlados (ErrorBoundary, window.onerror)
 * y quedan registrados en el log de errores del backend junto con los del servidor.
 */
router.post(
  '/logs/client',
  clientLogLimiter,
  optionalAuthenticate,
  validate({ body: clientLogSchema }),
  (req, res) => {
    const body = req.body as z.infer<typeof clientLogSchema>;
    logger.error(`[CLIENTE] ${body.message}`, {
      source: 'frontend',
      stack: body.stack,
      componentStack: body.componentStack,
      url: body.url,
      userAgent: body.userAgent,
      userId: req.user?.id ?? null,
    });
    res.status(204).send();
  },
);

export default router;
