import { apiClient } from './api/apiClient.js';

export const clientsService = {
  list: () => apiClient.get('/clients'),
  getById: (id) => apiClient.get(`/clients/${id}`),
  create: (payload) => apiClient.post('/clients', payload),
  update: (id, payload) => apiClient.put(`/clients/${id}`, payload),
  remove: (id) => apiClient.delete(`/clients/${id}`),
};
