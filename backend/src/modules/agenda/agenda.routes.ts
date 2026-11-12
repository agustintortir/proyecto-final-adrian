import { Router } from 'express';
import { authenticate, requireRole } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { idParamsSchema } from '../../utils/validation';
import * as agendaController from './agenda.controller';
import { createAgendaItemSchema, itemParamsSchema, updateAgendaItemSchema } from './agenda.schemas';

const router = Router();
const organizerOnly = [authenticate, requireRole('organizer')];

// Agenda de un evento (pública)
router.get('/events/:id/agenda', validate({ params: idParamsSchema }), agendaController.list);
// Alta / edición / baja de sesiones: solo el organizador dueño del evento
router.post(
  '/events/:id/agenda',
  ...organizerOnly,
  validate({ params: idParamsSchema, body: createAgendaItemSchema }),
  agendaController.create,
);
router.put(
  '/agenda/:itemId',
  ...organizerOnly,
  validate({ params: itemParamsSchema, body: updateAgendaItemSchema }),
  agendaController.update,
);
router.delete(
  '/agenda/:itemId',
  ...organizerOnly,
  validate({ params: itemParamsSchema }),
  agendaController.remove,
);

export default router;
