import { App as AntApp, ConfigProvider, theme } from 'antd';
import esES from 'antd/locale/es_ES';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { UnreadMessagesProvider } from './context/UnreadMessagesContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FeedbackBridge } from './components/FeedbackBridge';
import { AppRoutes } from './routes/AppRoutes';

/**
 * Configuración de Ant Design según el tema elegido (claro u oscuro).
 * Ant Design genera toda la paleta a partir de unos pocos colores base ("tokens").
 */
function ThemedApp() {
  const { isDark } = useTheme();

  return (
    <ConfigProvider
      locale={esES}
      theme={{
        algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorPrimary: isDark ? '#4d6bfe' : '#2f54eb',
          borderRadius: 8,
          ...(isDark ? { colorBgBase: '#0b1020' } : { colorBgLayout: '#f5f7fb' }),
        },
      }}
    >
      <AntApp>
        <FeedbackBridge />
        <ErrorBoundary>
          <BrowserRouter>
            <AuthProvider>
              <UnreadMessagesProvider>
                <AppRoutes />
              </UnreadMessagesProvider>
            </AuthProvider>
          </BrowserRouter>
        </ErrorBoundary>
      </AntApp>
    </ConfigProvider>
  );
}

/**
 * Componente raíz. Arma los "proveedores" globales:
 *  - ThemeProvider: modo claro / oscuro
 *  - ConfigProvider: idioma español y colores de Ant Design
 *  - AntApp + FeedbackBridge: mensajes y notificaciones accesibles desde cualquier lado
 *  - ErrorBoundary: pantalla amigable si algo explota
 *  - BrowserRouter: ruteo
 *  - AuthProvider: sesión del usuario
 *  - UnreadMessagesProvider: badge de mensajes sin leer
 */
export default function App() {
  return (
    <ThemeProvider>
      <ThemedApp />
    </ThemeProvider>
  );
}
