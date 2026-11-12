import type { AuthUser } from './auth';

// Agrega la propiedad "user" al objeto Request de Express (la completa el middleware authenticate).
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
