import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { User } from '../../models/User';
import { conflict, unauthorized } from '../../utils/AppError';
import type { AuthUser, JwtPayload } from '../../types/auth';
import type { LoginInput, RegisterInput } from './auth.schemas';

/** Costo del hash de bcrypt: 10 rondas es el estándar recomendado (seguro y rápido). */
const SALT_ROUNDS = 10;

/** Firma un JWT con el id y el rol del usuario. Expira según JWT_EXPIRES_IN. */
function signToken(userId: string, role: AuthUser['role']): string {
  const payload: JwtPayload = { sub: userId, role };
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

/** Registro: valida email único, hashea la contraseña y devuelve token + usuario. */
export async function register(input: RegisterInput) {
  const exists = await User.exists({ email: input.email });
  if (exists) throw conflict('Ya existe una cuenta registrada con ese email', 'EMAIL_TAKEN');

  const { password, ...profile } = input;
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ ...profile, passwordHash });

  return { token: signToken(user.id, user.role), user: user.toJSON() };
}

/** Login: busca por email, compara el hash y devuelve token + usuario. */
export async function login({ email, password }: LoginInput) {
  // "+passwordHash" porque el campo tiene select:false en el modelo
  const user = await User.findOne({ email }).select('+passwordHash');
  // Mismo mensaje para "no existe" y "contraseña incorrecta": no revelamos qué emails están registrados.
  const invalid = unauthorized('Email o contraseña incorrectos', 'INVALID_CREDENTIALS');
  if (!user) throw invalid;

  const passwordOk = await bcrypt.compare(password, user.passwordHash);
  if (!passwordOk) throw invalid;

  return { token: signToken(user.id, user.role), user: user.toJSON() };
}

/**
 * Verifica un JWT y devuelve los datos del usuario (lo usa el middleware authenticate).
 * jwt.verify lanza TokenExpiredError / JsonWebTokenError, que el errorHandler traduce a 401.
 */
export async function getUserFromToken(token: string): Promise<AuthUser> {
  const payload = jwt.verify(token, env.JWT_SECRET) as unknown as JwtPayload;
  const user = await User.findById(payload.sub).select('name email role').lean();
  if (!user) throw unauthorized('El usuario de la sesión ya no existe', 'USER_NOT_FOUND');
  return { id: String(user._id), role: user.role, name: user.name, email: user.email };
}

export async function getCurrentUser(userId: string) {
  const user = await User.findById(userId);
  if (!user) throw unauthorized('El usuario de la sesión ya no existe', 'USER_NOT_FOUND');
  return user.toJSON();
}
