import { Router } from 'express';
import { authenticate, requireRole } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { idParamsSchema } from '../../utils/validation';
import * as messagesController from './messages.controller';
import { sendMessageSchema } from './messages.schemas';

const router = Router();
const participantOnly = [authenticate, requireRole('participant')];

// GET: lista los mensajes y marca como leídos los recibidos
router.get(
  '/connections/:id/messages',
  ...participantOnly,
  validate({ params: idParamsSchema }),
  messagesController.list,
);
router.post(
  '/connections/:id/messages',
  ...participantOnly,
  validate({ params: idParamsSchema, body: sendMessageSchema }),
  messagesController.send,
);
// Para el badge de mensajes no leídos (el front lo consulta periódicamente)
router.get('/messages/unread-count', ...participantOnly, messagesController.unreadCount);

export default router;
