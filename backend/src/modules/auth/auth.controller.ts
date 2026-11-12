import { asyncHandler } from '../../utils/asyncHandler';
import { getAuthUser } from '../../middlewares/auth';
import * as authService from './auth.service';
import type { LoginInput, RegisterInput } from './auth.schemas';

/**
 * Los controllers solo traducen HTTP <-> service:
 * leen req (ya validado por zod), llaman al service y responden.
 * NO tienen lógica de negocio ni tocan Mongoose.
 */

export const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body as RegisterInput);
  res.status(201).json(result);
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body as LoginInput);
  res.json(result);
});

export const me = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(getAuthUser(req).id);
  res.json(user);
});
