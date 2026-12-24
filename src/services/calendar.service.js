import { apiClient } from './api/apiClient.js';

export const calendarService = {
  list: () => apiClient.get('/calendar'),
  getById: (id) => apiClient.get(`/calendar/${id}`),
  create: (payload) => apiClient.post('/calendar', payload),
  update: (id, payload) => apiClient.put(`/calendar/${id}`, payload),
  remove: (id) => apiClient.delete(`/calendar/${id}`),
};
