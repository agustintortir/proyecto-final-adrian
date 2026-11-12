import { App as AntApp, ConfigProvider } from 'antd';
import esES from 'antd/locale/es_ES';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { UnreadMessagesProvider } from './context/UnreadMessagesContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FeedbackBridge } from './components/FeedbackBridge';
import { AppRoutes } from './routes/AppRoutes';

/**
 * Componente raíz. Arma los "proveedores" globales:
 *  - ConfigProvider: idioma español y colores de Ant Design
 *  - AntApp + FeedbackBridge: mensajes y notificaciones accesibles desde cualquier lado
 *  - ErrorBoundary: pantalla amigable si algo explota
 *  - BrowserRouter: ruteo
 *  - AuthProvider: sesión del usuario
 *  - UnreadMessagesProvider: badge de mensajes sin leer
 */
export default function App() {
  return (
    <ConfigProvider locale={esES} theme={{ token: { colorPrimary: '#2f54eb', borderRadius: 8 } }}>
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
