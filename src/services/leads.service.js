import { apiClient } from './api/apiClient.js';

export const leadsService = {
  list: () => apiClient.get('/leads'),
  getById: (id) => apiClient.get(`/leads/${id}`),
  create: (payload) => apiClient.post('/leads', payload),
  update: (id, payload) => apiClient.put(`/leads/${id}`, payload),
  remove: (id) => apiClient.delete(`/leads/${id}`),
  convertToClient: (id) => apiClient.post(`/leads/${id}/convert`, {}),
};
