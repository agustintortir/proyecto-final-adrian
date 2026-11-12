import type { User } from '../types';

/**
 * Persistencia de la sesión en localStorage.
 * El token JWT se guarda acá y el interceptor de axios lo agrega a cada request.
 */
const TOKEN_KEY = 'nh_token';
const USER_KEY = 'nh_user';

export const sessionStorageKeys = { TOKEN_KEY, USER_KEY };

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): User | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function saveSession(token: string, user: User) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function saveUser(user: User) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
