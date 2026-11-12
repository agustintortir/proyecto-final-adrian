import { App } from 'antd';
import { useEffect } from 'react';
import { registerFeedback } from '../utils/feedback';

/**
 * Componente "puente": toma message/notification del contexto de Ant Design
 * y los registra para poder usarlos fuera de React (en el interceptor de axios).
 * No renderiza nada.
 */
export function FeedbackBridge() {
  const { message, notification } = App.useApp();
  useEffect(() => {
    registerFeedback(message, notification);
  }, [message, notification]);
  return null;
}
