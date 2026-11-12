import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authApi, type RegisterPayload } from '../api/auth';
import type { User } from '../types';
import { clearSession, getStoredUser, getToken, saveSession, saveUser } from '../utils/storage';

/**
 * Estado GLOBAL de autenticación: quién está logueado y funciones para login/registro/logout.
 * Cualquier componente lo usa con:  const { user, login, logout } = useAuth();
 */
interface AuthContextValue {
  user: User | null;
  /** true mientras se verifica el token guardado al abrir la app */
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => void;
  /** Actualiza los datos del usuario en memoria (ej: después de editar el perfil). */
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Arrancamos con el usuario guardado para no "parpadear" mientras se valida el token
  const [user, setUser] = useState<User | null>(() => getStoredUser());
  const [loading, setLoading] = useState<boolean>(() => Boolean(getToken()));

  // Al abrir la app: si hay token, lo validamos contra el backend (GET /auth/me)
  useEffect(() => {
    if (!getToken()) return;
    authApi
      .me()
      .then((freshUser) => {
        setUser(freshUser);
        saveUser(freshUser);
      })
      .catch(() => {
        // Token inválido o vencido: el interceptor ya limpió la sesión
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { token, user: loggedUser } = await authApi.login(email, password);
    saveSession(token, loggedUser);
    setUser(loggedUser);
    return loggedUser;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const { token, user: newUser } = await authApi.register(payload);
    saveSession(token, newUser);
    setUser(newUser);
    return newUser;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  const updateUser = useCallback((updated: User) => {
    saveUser(updated);
    setUser(updated);
  }, []);

  const value = useMemo(
    () => ({ user, loading, isAuthenticated: Boolean(user), login, register, logout, updateUser }),
    [user, loading, login, register, logout, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return context;
}

/** Ruta "home" según el rol (a dónde ir después del login). */
export const homePathFor = (user: User | null) =>
  user?.role === 'organizer' ? '/organizer/dashboard' : '/events';
