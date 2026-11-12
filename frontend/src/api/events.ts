import { api } from './client';
import type { EventDetail, EventStatus, EventType, NetworkingEvent, Paginated } from '../types';

export interface EventFilters {
  type?: EventType;
  search?: string;
  from?: string;
  to?: string;
  when?: 'upcoming' | 'past' | 'all';
  page?: number;
  limit?: number;
}

export interface EventPayload {
  title: string;
  type: EventType;
  description: string;
  location: string;
  isOnline: boolean;
  startDate: string;
  endDate: string;
  capacity: number;
  tags: string[];
  status: EventStatus;
}

export const eventsApi = {
  list: (filters: EventFilters) =>
    api.get<Paginated<NetworkingEvent>>('/events', { params: filters }).then((res) => res.data),

  getById: (id: string) => api.get<EventDetail>(`/events/${id}`).then((res) => res.data),

  mine: () => api.get<NetworkingEvent[]>('/events/mine').then((res) => res.data),

  create: (payload: EventPayload) =>
    api.post<NetworkingEvent>('/events', payload).then((res) => res.data),

  update: (id: string, payload: Partial<EventPayload>) =>
    api.put<NetworkingEvent>(`/events/${id}`, payload).then((res) => res.data),

  cancel: (id: string) => api.delete<NetworkingEvent>(`/events/${id}`).then((res) => res.data),

  uploadCover: (id: string, file: File) => {
    const form = new FormData();
    form.append('image', file);
    return api.post<NetworkingEvent>(`/events/${id}/cover`, form).then((res) => res.data);
  },
};
