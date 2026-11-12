import { Router } from 'express';
import { authenticate, requireRole } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { idParamsSchema } from '../../utils/validation';
import * as registrationsController from './registrations.controller';
import { exportQuerySchema } from './registrations.schemas';

const router = Router();
const participantOnly = [authenticate, requireRole('participant')];
const organizerOnly = [authenticate, requireRole('organizer')];

// Participante: inscribirse / cancelar / ver mis inscripciones
router.post(
  '/events/:id/register',
  ...participantOnly,
  validate({ params: idParamsSchema }),
  registrationsController.register,
);
router.delete(
  '/events/:id/register',
  ...participantOnly,
  validate({ params: idParamsSchema }),
  registrationsController.cancel,
);
router.get('/registrations/me', ...participantOnly, registrationsController.listMine);

// Organizador dueño: ver y descargar inscriptos (?format=csv|xlsx)
router.get(
  '/events/:id/registrations',
  ...organizerOnly,
  validate({ params: idParamsSchema }),
  registrationsController.listByEvent,
);
router.get(
  '/events/:id/registrations/export',
  ...organizerOnly,
  validate({ params: idParamsSchema, query: exportQuerySchema }),
  registrationsController.exportByEvent,
);

export default router;
