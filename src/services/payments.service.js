import { apiClient } from './api/apiClient.js';

export const paymentsService = {
  list: () => apiClient.get('/payments'),
  getById: (id) => apiClient.get(`/payments/${id}`),
  create: (payload) => apiClient.post('/payments', payload),
  update: (id, payload) => apiClient.put(`/payments/${id}`, payload),
  remove: (id) => apiClient.delete(`/payments/${id}`),
};
