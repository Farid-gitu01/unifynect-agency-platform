import { apiClient } from './api/apiClient.js';

export const dashboardService = {
  getSummary() {
    return apiClient.get('/dashboard');
  },
};
