import type { EventStatus, NetworkingEvent } from '../types';

/**
 * Estado "real" de un evento para MOSTRAR en pantalla.
 * Un evento publicado cuya fecha de fin ya pasó se muestra como "Finalizado",
 * aunque en la base siga guardado como "published" (no hace falta un proceso que lo actualice).
 */
export function effectiveStatus(event: Pick<NetworkingEvent, 'status' | 'endDate'>): EventStatus {
  if (event.status === 'published' && new Date(event.endDate) < new Date()) return 'finished';
  return event.status;
}
