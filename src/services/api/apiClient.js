/**
 * Future Backend REST API Client Boundary
 * ---------------------------------------
 * Currently inactive in frontend-only demo mode.
 * When the Node.js + Express + MongoDB Atlas backend is ready,
 * service files can swap mockStore calls for apiClient.get/post/put/delete.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.message || `Request failed with status ${response.status}`);
  }

  return response.json();
}

export const apiClient = {
  baseUrl: API_BASE_URL,
  isDemoMode: (import.meta.env.VITE_APP_MODE || 'demo') === 'demo',
  get: (endpoint, options) => request(endpoint, { method: 'GET', ...options }),
  post: (endpoint, data, options) =>
    request(endpoint, { method: 'POST', body: JSON.stringify(data), ...options }),
  put: (endpoint, data, options) =>
    request(endpoint, { method: 'PUT', body: JSON.stringify(data), ...options }),
  patch: (endpoint, data, options) =>
    request(endpoint, { method: 'PATCH', body: JSON.stringify(data), ...options }),
  delete: (endpoint, options) => request(endpoint, { method: 'DELETE', ...options }),
};
