import { Router } from 'express';
import { authenticate } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { authLimiter } from '../../middlewares/rateLimit';
import * as authController from './auth.controller';
import { loginSchema, registerSchema } from './auth.schemas';

const router = Router();

// POST /api/auth/register  -> crear cuenta (organizer o participant)
router.post(
  '/auth/register',
  authLimiter,
  validate({ body: registerSchema }),
  authController.register,
);
// POST /api/auth/login     -> devuelve { token, user }
router.post('/auth/login', authLimiter, validate({ body: loginSchema }), authController.login);
// GET  /api/auth/me        -> usuario del token
router.get('/auth/me', authenticate, authController.me);

export default router;
