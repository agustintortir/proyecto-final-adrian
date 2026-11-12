import { api } from './client';
import type { DirectoryUser, Paginated, User } from '../types';

export type UpdateProfilePayload = Partial<
  Pick<User, 'name' | 'company' | 'position' | 'industry' | 'interests' | 'bio' | 'linkedinUrl'>
>;

export interface DirectoryFilters {
  search?: string;
  industry?: string;
  interest?: string;
  page?: number;
  limit?: number;
}

export const usersApi = {
  getMe: () => api.get<User>('/users/me').then((res) => res.data),

  updateMe: (payload: UpdateProfilePayload) =>
    api.put<User>('/users/me', payload).then((res) => res.data),

  uploadAvatar: (file: File) => {
    const form = new FormData();
    form.append('image', file);
    return api.post<User>('/users/me/avatar', form).then((res) => res.data);
  },

  getById: (id: string) => api.get<DirectoryUser>(`/users/${id}`).then((res) => res.data),

  directory: (filters: DirectoryFilters) =>
    api.get<Paginated<DirectoryUser>>('/users', { params: filters }).then((res) => res.data),
};
