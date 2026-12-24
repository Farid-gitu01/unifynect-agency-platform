import { apiClient } from './api/apiClient.js';

export const expensesService = {
  list: () => apiClient.get('/expenses'),
  getById: (id) => apiClient.get(`/expenses/${id}`),
  create: (payload) => apiClient.post('/expenses', payload),
  update: (id, payload) => apiClient.put(`/expenses/${id}`, payload),
  remove: (id) => apiClient.delete(`/expenses/${id}`),
};
