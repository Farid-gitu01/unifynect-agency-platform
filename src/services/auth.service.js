import { apiClient, setInMemoryCsrfToken } from './api/apiClient.js';

export const authService = {
  async login(credentials) {
    const res = await apiClient.post('/auth/login', credentials);
    if (res.csrfToken) setInMemoryCsrfToken(res.csrfToken);
    return res.user;
  },

  async logout() {
    setInMemoryCsrfToken('');
    return apiClient.post('/auth/logout', {});
  },

  async getMe() {
    const res = await apiClient.get('/auth/me');
    if (res.csrfToken) setInMemoryCsrfToken(res.csrfToken);
    return res.user;
  },
};
