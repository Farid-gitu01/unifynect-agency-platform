import { apiClient } from './api/apiClient.js';

export const projectsService = {
  list: () => apiClient.get('/projects'),
  getById: (id) => apiClient.get(`/projects/${id}`),
  create: (payload) => apiClient.post('/projects', payload),
  update: (id, payload) => apiClient.put(`/projects/${id}`, payload),
  remove: (id) => apiClient.delete(`/projects/${id}`),
  addActivity: (projectId, text) => apiClient.post(`/projects/${projectId}/activity`, { text }),
};
