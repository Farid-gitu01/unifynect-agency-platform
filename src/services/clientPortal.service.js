import { apiClient } from './api/apiClient.js';

export const clientPortalService = {
  getPortalData(clientId) {
    const query = clientId ? `?clientId=${encodeURIComponent(clientId)}` : '';
    return apiClient.get(`/client-portal${query}`);
  },

  reply(conversationId, text) {
    return apiClient.post(`/client-portal/conversations/${conversationId}/messages`, { text });
  },
};
