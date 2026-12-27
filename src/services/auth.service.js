import { apiClient, setInMemoryCsrfToken } from './api/apiClient.js';

export const authService = {
  async login(credentials) {
    const res = await apiClient.post('/auth/login', credentials);
    if (res.csrfToken) setInMemoryCsrfToken(res.csrfToken);
    return res.user;
  },

  async logout() {
    const res = await apiClient.post('/auth/logout', {});
    setInMemoryCsrfToken('');
    return res;
  },

  async getMe() {
    const res = await apiClient.get('/auth/me');
    if (res.csrfToken) setInMemoryCsrfToken(res.csrfToken);
    return res.user;
  },
};
