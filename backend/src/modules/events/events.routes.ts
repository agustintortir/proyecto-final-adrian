import { Router } from 'express';
import { authenticate, optionalAuthenticate, requireRole } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { uploadImage } from '../../middlewares/upload';
import { idParamsSchema } from '../../utils/validation';
import * as eventsController from './events.controller';
import { createEventSchema, listEventsQuerySchema, updateEventSchema } from './events.schemas';

const router = Router();
const organizerOnly = [authenticate, requireRole('organizer')];

// Públicas
router.get('/events', validate({ query: listEventsQuerySchema }), eventsController.list);
// "/events/mine" va ANTES de "/events/:id"
router.get('/events/mine', ...organizerOnly, eventsController.listMine);
router.get(
  '/events/:id',
  validate({ params: idParamsSchema }),
  optionalAuthenticate,
  eventsController.getById,
);

// Solo organizadores (y el ownership se valida en el service)
router.post(
  '/events',
  ...organizerOnly,
  validate({ body: createEventSchema }),
  eventsController.create,
);
router.put(
  '/events/:id',
  ...organizerOnly,
  validate({ params: idParamsSchema, body: updateEventSchema }),
  eventsController.update,
);
router.delete(
  '/events/:id',
  ...organizerOnly,
  validate({ params: idParamsSchema }),
  eventsController.cancel,
);
router.post(
  '/events/:id/cover',
  ...organizerOnly,
  validate({ params: idParamsSchema }),
  uploadImage,
  eventsController.uploadCover,
);

export default router;
