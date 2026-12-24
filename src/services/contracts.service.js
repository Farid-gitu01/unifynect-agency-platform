import { apiClient } from './api/apiClient.js';

export const contractsService = {
  list: () => apiClient.get('/contracts'),
  getById: (id) => apiClient.get(`/contracts/${id}`),
  create: (payload) => apiClient.post('/contracts', payload),
  update: (id, payload) => apiClient.put(`/contracts/${id}`, payload),
  remove: (id) => apiClient.delete(`/contracts/${id}`),
};
