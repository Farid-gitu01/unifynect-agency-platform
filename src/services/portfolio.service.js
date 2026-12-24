import { apiClient } from './api/apiClient.js';

export const portfolioService = {
  list: () => apiClient.get('/portfolio'),
  getById: (id) => apiClient.get(`/portfolio/${id}`),
  create: (payload) => apiClient.post('/portfolio', payload),
  update: (id, payload) => apiClient.put(`/portfolio/${id}`, payload),
  remove: (id) => apiClient.delete(`/portfolio/${id}`),
};
