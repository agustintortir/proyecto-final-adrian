import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button, Result, Space } from 'antd';
import { reportClientError } from '../api/logs';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Atrapa errores de RENDER de React (por ejemplo, acceder a una propiedad de undefined)
 * para que la app no quede en blanco. Muestra una pantalla amigable y
 * reporta el error al backend (POST /api/logs/client), que lo guarda en error-*.log.
 *
 * Tiene que ser un componente de clase: es la única forma de usar componentDidCatch.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    void reportClientError({
      message: error.message,
      stack: error.stack,
      componentStack: info.componentStack ?? undefined,
    });
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <Result
        status="500"
        title="Algo salió mal"
        subTitle="Ocurrió un error inesperado en la aplicación. Ya lo registramos para revisarlo."
        extra={
          <Space>
            <Button type="primary" onClick={() => window.location.assign('/')}>
              Volver al inicio
            </Button>
            <Button onClick={() => window.location.reload()}>Recargar la página</Button>
          </Space>
        }
      />
    );
  }
}
