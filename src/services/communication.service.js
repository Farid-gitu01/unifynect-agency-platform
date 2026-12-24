import { apiClient } from './api/apiClient.js';

export const communicationService = {
  list: () => apiClient.get('/communication'),
  create: (payload) => apiClient.post('/communication', payload),
  sendMessage: (conversationId, { text }) =>
    apiClient.post(`/communication/${conversationId}/messages`, { text }),
  markRead: (conversationId) => apiClient.patch(`/communication/${conversationId}/read`, {}),
};
