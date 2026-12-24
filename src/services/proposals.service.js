import { apiClient } from './api/apiClient.js';

export const proposalsService = {
  list: () => apiClient.get('/proposals'),
  getById: (id) => apiClient.get(`/proposals/${id}`),
  create: (payload) => apiClient.post('/proposals', payload),
  update: (id, payload) => apiClient.put(`/proposals/${id}`, payload),
  remove: (id) => apiClient.delete(`/proposals/${id}`),
};
