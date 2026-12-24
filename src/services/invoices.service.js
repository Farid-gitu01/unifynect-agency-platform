import { apiClient } from './api/apiClient.js';

export const invoicesService = {
  list: () => apiClient.get('/invoices'),
  getById: (id) => apiClient.get(`/invoices/${id}`),
  create: (payload) => apiClient.post('/invoices', payload),
  update: (id, payload) => apiClient.put(`/invoices/${id}`, payload),
  remove: (id) => apiClient.delete(`/invoices/${id}`),
};
