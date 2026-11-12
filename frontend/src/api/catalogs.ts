import { api } from './client';
import type { Catalogs } from '../types';

export const catalogsApi = {
  get: () => api.get<Catalogs>('/catalogs').then((res) => res.data),
};
