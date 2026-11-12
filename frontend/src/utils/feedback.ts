import type { MessageInstance } from 'antd/es/message/interface';
import type { NotificationInstance } from 'antd/es/notification/interface';

/**
 * Acceso a los mensajes/notificaciones de Ant Design desde CUALQUIER archivo
 * (por ejemplo el interceptor de axios, que no es un componente React).
 *
 * El componente <FeedbackBridge /> (dentro de <App> de AntD) registra las instancias acá.
 */
let messageApi: MessageInstance | null = null;
let notificationApi: NotificationInstance | null = null;

export function registerFeedback(message: MessageInstance, notification: NotificationInstance) {
  messageApi = message;
  notificationApi = notification;
}

export const feedback = {
  success(text: string) {
    messageApi?.success(text);
  },
  info(text: string) {
    messageApi?.info(text);
  },
  warning(text: string) {
    messageApi?.warning(text);
  },
  /** Error con título y descripción (se usa para errores de la API). */
  error(description: string, title = 'Ocurrió un error') {
    if (notificationApi)
      notificationApi.error({ message: title, description, placement: 'topRight' });
    else console.error(description);
  },
};
