import { Router } from 'express';
import { authenticate, requireRole } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { idParamsSchema } from '../../utils/validation';
import * as connectionsController from './connections.controller';
import {
  createConnectionSchema,
  listConnectionsQuerySchema,
  respondConnectionSchema,
} from './connections.schemas';

const router = Router();
const participantOnly = [authenticate, requireRole('participant')];

router.post(
  '/connections',
  ...participantOnly,
  validate({ body: createConnectionSchema }),
  connectionsController.create,
);
// GET /api/connections?status=pending|accepted|rejected&direction=received|sent|all
router.get(
  '/connections',
  ...participantOnly,
  validate({ query: listConnectionsQuerySchema }),
  connectionsController.list,
);
// PATCH /api/connections/:id  body: { status: 'accepted' | 'rejected' }
router.patch(
  '/connections/:id',
  ...participantOnly,
  validate({ params: idParamsSchema, body: respondConnectionSchema }),
  connectionsController.respond,
);

export default router;
