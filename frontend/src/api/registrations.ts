import { api } from './client';
import type { EventRegistrations, MyRegistrations, Registration } from '../types';
import { downloadFile } from '../utils/download';

export const registrationsApi = {
  register: (eventId: string) =>
    api.post<Registration>(`/events/${eventId}/register`).then((res) => res.data),

  cancel: (eventId: string) =>
    api.delete<Registration>(`/events/${eventId}/register`).then((res) => res.data),

  mine: () => api.get<MyRegistrations>('/registrations/me').then((res) => res.data),

  byEvent: (eventId: string) =>
    api.get<EventRegistrations>(`/events/${eventId}/registrations`).then((res) => res.data),

  /** Descarga el listado de inscriptos (CSV o Excel). */
  export: (eventId: string, format: 'csv' | 'xlsx') =>
    downloadFile(`/events/${eventId}/registrations/export`, { format }, `inscriptos.${format}`),
};
