import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || '';

function readCookie(name) {
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : '';
}

export const api = axios.create({
  baseURL: `${BASE_URL}/api`,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toUpperCase();
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const csrf = readCookie('hos_csrf_token');
    if (csrf) {
      config.headers['X-CSRF-Token'] = csrf;
    }
  }
  return config;
});

let unauthorizedHandler = null;
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err?.response?.status;
    const url = err?.config?.url || '';
    if (
      status === 401 &&
      url.startsWith('/admin') &&
      !url.includes('/admin/auth/login') &&
      !url.includes('/admin/auth/me')
    ) {
      if (unauthorizedHandler) unauthorizedHandler();
    }
    return Promise.reject(err);
  }
);

export async function ensureCsrfToken() {
  if (!readCookie('hos_csrf_token')) {
    await api.get('/admin/auth/csrf');
  }
}
