import { Router } from 'express';
import { authenticate } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { uploadImage } from '../../middlewares/upload';
import { idParamsSchema } from '../../utils/validation';
import * as usersController from './users.controller';
import { directoryQuerySchema, updateMeSchema } from './users.schemas';

const router = Router();

// IMPORTANTE: las rutas "/users/me" van ANTES que "/users/:id" (si no, "me" se tomaría como un id).
router.get('/users/me', authenticate, usersController.getMe);
router.put('/users/me', authenticate, validate({ body: updateMeSchema }), usersController.updateMe);
router.post('/users/me/avatar', authenticate, uploadImage, usersController.uploadAvatar);
// Directorio de participantes: ?search=&industry=&interest=&page=&limit=
router.get('/users', authenticate, validate({ query: directoryQuerySchema }), usersController.list);
// Perfil público (sin datos sensibles)
router.get(
  '/users/:id',
  authenticate,
  validate({ params: idParamsSchema }),
  usersController.getById,
);

export default router;
