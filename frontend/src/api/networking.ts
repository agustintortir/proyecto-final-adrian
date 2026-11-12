import { api } from './client';
import type { Connection, ConnectionStatus, Message, Suggestion } from '../types';

export const networkingApi = {
  suggestions: (params: { eventId?: string; limit?: number } = {}) =>
    api.get<Suggestion[]>('/networking/suggestions', { params }).then((res) => res.data),
};

export const connectionsApi = {
  create: (payload: { recipientId: string; message?: string; eventId?: string }) =>
    api.post<Connection>('/connections', payload).then((res) => res.data),

  list: (params: { status?: ConnectionStatus; direction?: 'received' | 'sent' | 'all' } = {}) =>
    api.get<Connection[]>('/connections', { params }).then((res) => res.data),

  respond: (id: string, status: 'accepted' | 'rejected') =>
    api.patch<Connection>(`/connections/${id}`, { status }).then((res) => res.data),
};

export const messagesApi = {
  list: (connectionId: string) =>
    api.get<Message[]>(`/connections/${connectionId}/messages`).then((res) => res.data),

  send: (connectionId: string, content: string) =>
    api.post<Message>(`/connections/${connectionId}/messages`, { content }).then((res) => res.data),

  // silent: es una consulta de fondo (polling), no molestamos al usuario si falla
  unreadCount: () =>
    api
      .get<{ count: number }>('/messages/unread-count', { silent: true })
      .then((res) => res.data.count),
};
