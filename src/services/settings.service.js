import { apiClient } from './api/apiClient.js';

export const settingsService = {
  getSettings: () => apiClient.get('/settings'),
  updateSettings: (payload) => apiClient.put('/settings', payload),
  updateOwnProfile: (payload) => apiClient.patch('/settings/profile', payload),
  listTeamDirectory: () => apiClient.get('/settings/team'),
  listUsers: () => apiClient.get('/settings/users'),
  createUser: (payload) => apiClient.post('/settings/users', payload),
  updateUser: (id, payload) => apiClient.put(`/settings/users/${id}`, payload),
  deleteUser: (id) => apiClient.delete(`/settings/users/${id}`),
  listNotifications: () => apiClient.get('/settings/notifications'),
  markNotificationsRead: () => apiClient.patch('/settings/notifications/read-all', {}),
  listJobs: () => apiClient.get('/settings/jobs'),
};
