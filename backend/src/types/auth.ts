import type { UserRole } from '../constants/catalogs';

/** Datos del usuario logueado que el middleware authenticate deja en req.user */
export interface AuthUser {
  id: string;
  role: UserRole;
  name: string;
  email: string;
}

/** Contenido (payload) del JWT. "sub" (subject) es el id del usuario. */
export interface JwtPayload {
  sub: string;
  role: UserRole;
}
