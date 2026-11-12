import { Tooltip } from 'antd';
import { MoonFilled, SunFilled } from '@ant-design/icons';
import { useTheme } from '../context/ThemeContext';

interface Props {
  /** "header": sobre el encabezado oscuro · "floating": flotando en las pantallas de login/registro */
  variant?: 'header' | 'floating';
}

/**
 * Botón de modo oscuro: en modo claro muestra una luna; al tocarlo la luna gira y se achica,
 * aparece un sol y toda la pantalla se pinta de oscuro con un círculo que se expande desde el botón.
 * Las animaciones del ícono están en styles.css (clases .theme-toggle*).
 */
export function ThemeToggle({ variant = 'header' }: Props) {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Activar modo claro' : 'Activar modo oscuro';

  return (
    <Tooltip title={label}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={isDark}
        className={`theme-toggle theme-toggle--${variant}${isDark ? ' is-dark' : ''}`}
        onClick={(event) => {
          // La animación arranca desde el centro del botón
          const rect = event.currentTarget.getBoundingClientRect();
          toggleTheme({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
        }}
      >
        <MoonFilled className="theme-toggle__icon theme-toggle__moon" />
        <SunFilled className="theme-toggle__icon theme-toggle__sun" />
      </button>
    </Tooltip>
  );
}
