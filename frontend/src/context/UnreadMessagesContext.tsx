import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { messagesApi } from '../api/networking';
import { useAuth } from './AuthContext';

/**
 * Cantidad de mensajes sin leer (para el badge del menú).
 * Se consulta al backend cada 15 segundos (polling) si el usuario es participante.
 * Las páginas pueden forzar una actualización con refresh() (ej: al abrir un chat).
 */
const POLL_INTERVAL_MS = 15000;

interface UnreadContextValue {
  unreadCount: number;
  refresh: () => void;
}

const UnreadMessagesContext = createContext<UnreadContextValue>({
  unreadCount: 0,
  refresh: () => undefined,
});

export function UnreadMessagesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const isParticipant = user?.role === 'participant';

  const refresh = useCallback(() => {
    if (!isParticipant) return;
    messagesApi
      .unreadCount()
      .then(setUnreadCount)
      .catch(() => undefined);
  }, [isParticipant]);

  useEffect(() => {
    if (!isParticipant) {
      setUnreadCount(0);
      return;
    }
    refresh();
    const timer = window.setInterval(refresh, POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isParticipant, refresh]);

  const value = useMemo(() => ({ unreadCount, refresh }), [unreadCount, refresh]);
  return <UnreadMessagesContext.Provider value={value}>{children}</UnreadMessagesContext.Provider>;
}

export const useUnreadMessages = () => useContext(UnreadMessagesContext);
