import type { ConnectionStatus, EventStatus, EventType, UserRole } from '../types';

/** Textos y colores para mostrar los valores internos en la interfaz. */

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  talk: 'Charla',
  fair: 'Feria',
  business_round: 'Ronda de negocios',
};

export const EVENT_TYPE_COLORS: Record<EventType, string> = {
  talk: 'blue',
  fair: 'purple',
  business_round: 'gold',
};

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  draft: 'Borrador',
  published: 'Publicado',
  cancelled: 'Cancelado',
  finished: 'Finalizado',
};

export const EVENT_STATUS_COLORS: Record<EventStatus, string> = {
  draft: 'default',
  published: 'green',
  cancelled: 'red',
  finished: 'geekblue',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  organizer: 'Organizador',
  participant: 'Participante',
};

export const CONNECTION_STATUS_LABELS: Record<ConnectionStatus, string> = {
  pending: 'Pendiente',
  accepted: 'Conectados',
  rejected: 'Rechazada',
};

/** Validación de imágenes antes de subirlas (igual que en el backend). */
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_SIZE_MB = 2;
