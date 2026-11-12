import { api } from './client';
import type { AgendaItem } from '../types';

export interface AgendaPayload {
  title: string;
  description?: string;
  speaker?: string;
  room?: string;
  startTime: string;
  endTime: string;
}

export const agendaApi = {
  list: (eventId: string) =>
    api.get<AgendaItem[]>(`/events/${eventId}/agenda`).then((res) => res.data),

  create: (eventId: string, payload: AgendaPayload) =>
    api.post<AgendaItem>(`/events/${eventId}/agenda`, payload).then((res) => res.data),

  update: (itemId: string, payload: Partial<AgendaPayload>) =>
    api.put<AgendaItem>(`/agenda/${itemId}`, payload).then((res) => res.data),

  remove: (itemId: string) => api.delete(`/agenda/${itemId}`),
};
