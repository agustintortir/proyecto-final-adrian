import { Router } from 'express';
import { authenticate, requireRole } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import * as networkingController from './networking.controller';
import { suggestionsQuerySchema } from './networking.schemas';

const router = Router();

// GET /api/networking/suggestions?eventId=&limit=
router.get(
  '/networking/suggestions',
  authenticate,
  requireRole('participant'),
  validate({ query: suggestionsQuerySchema }),
  networkingController.suggestions,
);

export default router;
