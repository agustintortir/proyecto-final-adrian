import type { Request, RequestHandler } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { forbidden, unauthorized } from '../utils/AppError';
import { getUserFromToken } from '../modules/auth/auth.service';
import { ROLE_LABELS_PLURAL, type UserRole } from '../constants/catalogs';
import type { AuthUser } from '../types/auth';

/** Saca el token del header "Authorization: Bearer <token>". */
function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice('Bearer '.length).trim() || null;
}

/**
 * AUTENTICACIÓN: verifica que la request traiga un JWT válido.
 * Si es válido, deja los datos del usuario en req.user. Si no, responde 401.
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token)
    throw unauthorized('Necesitás iniciar sesión para acceder a este recurso', 'NO_TOKEN');
  req.user = await getUserFromToken(token);
  next();
});

/**
 * Igual que authenticate pero NO obliga a estar logueado (para rutas públicas que
 * muestran algo extra si hay usuario, ej: "ya estás inscripto" en el detalle de un evento).
 */
export const optionalAuthenticate = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (token) {
    try {
      req.user = await getUserFromToken(token);
    } catch {
      // Token inválido o vencido en una ruta pública: seguimos como visitante anónimo.
    }
  }
  next();
});

/**
 * AUTORIZACIÓN por rol: se usa DESPUÉS de authenticate.
 * Ej: router.post('/events', authenticate, requireRole('organizer'), ...)
 */
export const requireRole =
  (...roles: UserRole[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(unauthorized('Necesitás iniciar sesión'));
    if (!roles.includes(req.user.role)) {
      const allowed = roles.map((role) => ROLE_LABELS_PLURAL[role]).join(' o ');
      return next(forbidden(`Esta acción está permitida solo para ${allowed}`, 'ROLE_NOT_ALLOWED'));
    }
    next();
  };

/** Devuelve el usuario logueado (o lanza 401). Evita usar "req.user!" en los controllers. */
export function getAuthUser(req: Request): AuthUser {
  if (!req.user) throw unauthorized('Necesitás iniciar sesión');
  return req.user;
}
