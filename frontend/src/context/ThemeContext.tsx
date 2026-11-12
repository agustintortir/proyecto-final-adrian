import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';

/**
 * MODO OSCURO / CLARO.
 * - Guarda la preferencia en localStorage (si no hay, usa la del sistema operativo).
 * - Ant Design cambia de colores con su "darkAlgorithm" (ver App.tsx).
 * - Animación: un círculo que se expande desde el botón (View Transitions API del navegador).
 *   Si el navegador no la soporta, o el usuario pidió "reducir movimiento", cambia sin animación.
 */
export type ThemeMode = 'light' | 'dark';

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  /** Cambia el tema. "origin" es el punto (en píxeles) desde donde arranca la animación. */
  toggleTheme: (origin?: { x: number; y: number }) => void;
}

const STORAGE_KEY = 'nh_theme';
const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getInitialMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // localStorage bloqueado (modo privado estricto): usamos la preferencia del sistema
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Marca el tema en <html data-theme="..."> para que el CSS propio (styles.css) también cambie. */
function applyDocumentTheme(mode: ThemeMode) {
  document.documentElement.dataset.theme = mode;
  document.documentElement.style.colorScheme = mode;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(getInitialMode);

  useEffect(() => {
    applyDocumentTheme(mode);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // sin persistencia: no pasa nada, el tema igual cambia
    }
  }, [mode]);

  const toggleTheme = useCallback(
    (origin?: { x: number; y: number }) => {
      const next: ThemeMode = mode === 'dark' ? 'light' : 'dark';
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (typeof document.startViewTransition !== 'function' || reduceMotion) {
        setMode(next);
        return;
      }

      // Radio necesario para que el círculo cubra toda la pantalla desde el punto de origen
      const x = origin?.x ?? window.innerWidth / 2;
      const y = origin?.y ?? 0;
      const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      // El navegador saca una "foto" de la pantalla actual, aplicamos el tema nuevo
      // de forma sincrónica y después anima la transición entre las dos.
      const transition = document.startViewTransition(() => {
        applyDocumentTheme(next);
        flushSync(() => setMode(next));
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
            },
            {
              duration: 650,
              easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
              pseudoElement: '::view-transition-new(root)',
            },
          );
        })
        .catch(() => undefined);
    },
    [mode],
  );

  const value = useMemo(
    () => ({ mode, isDark: mode === 'dark', toggleTheme }),
    [mode, toggleTheme],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme debe usarse dentro de <ThemeProvider>');
  return context;
}
