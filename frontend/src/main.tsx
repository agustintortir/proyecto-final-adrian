import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'antd/dist/reset.css';
import './styles.css';
import './utils/format'; // configura dayjs en español
import App from './App';
import { reportClientError } from './api/logs';

/**
 * Errores fuera de React (scripts, promesas sin catch): también se reportan al backend.
 * Los errores de la API ya los maneja el interceptor de axios, por eso se ignoran acá.
 */
window.addEventListener('error', (event) => {
  void reportClientError({ message: event.message, stack: event.error?.stack });
});
window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason as
    { isApiError?: boolean; message?: string; stack?: string } | undefined;
  if (reason?.isApiError) return;
  void reportClientError({
    message: `Promesa rechazada: ${reason?.message ?? String(reason)}`,
    stack: reason?.stack,
  });
});

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
