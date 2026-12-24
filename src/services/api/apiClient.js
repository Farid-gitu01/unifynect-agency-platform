const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1').replace(
  /\/+$/,
  ''
);

let inMemoryCsrfToken = '';

export function setInMemoryCsrfToken(token) {
  inMemoryCsrfToken = token || '';
}

function getCookie(name) {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const method = (options.method || 'GET').toUpperCase();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const csrfToken = inMemoryCsrfToken || getCookie('unifynect_csrf');
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }
  }

  const response = await fetch(url, {
    credentials: 'include',
    ...options,
    method,
    headers,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (
      response.status === 401 &&
      !endpoint.startsWith('/auth/login') &&
      !endpoint.startsWith('/auth/me')
    ) {
      window.dispatchEvent(new CustomEvent('unifynect:unauthorized'));
    }

    const detailMsg = Array.isArray(payload?.error?.details)
      ? payload.error.details.map((d) => d.message).join(' ')
      : '';
    const err = new Error(
      detailMsg || payload?.error?.message || payload?.message || `Request failed (${response.status})`
    );
    err.status = response.status;
    err.code = payload?.error?.code;
    throw err;
  }

  return payload?.data !== undefined ? payload.data : payload;
}

export const apiClient = {
  baseUrl: API_BASE_URL,
  get: (endpoint, options) => request(endpoint, { method: 'GET', ...options }),
  post: (endpoint, data, options) =>
    request(endpoint, { method: 'POST', body: JSON.stringify(data), ...options }),
  put: (endpoint, data, options) =>
    request(endpoint, { method: 'PUT', body: JSON.stringify(data), ...options }),
  patch: (endpoint, data, options) =>
    request(endpoint, { method: 'PATCH', body: JSON.stringify(data), ...options }),
  delete: (endpoint, options) => request(endpoint, { method: 'DELETE', ...options }),
  uploadFormData: (endpoint, formData, options) =>
    request(endpoint, { method: 'POST', body: formData, ...options }),
};
