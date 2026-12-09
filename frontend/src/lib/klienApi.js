import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api');

export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('digi_karya_token');
  if (token && token !== 'undefined' && token !== 'null') {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const PUBLIC_AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/forgot-password', '/auth/reset-password'];
const MUTATION_METHODS = new Set(['post', 'put', 'patch', 'delete']);
export const DATA_CHANGED_EVENT = 'kasus:data-changed';

export function notifyDataChanged(detail = {}) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DATA_CHANGED_EVENT, { detail }));
  }
}

api.interceptors.response.use(
  (response) => {
    const method = String(response?.config?.method || '').toLowerCase();
    const reqUrl = response?.config?.url || '';
    const isAuth = reqUrl.includes('/auth/');
    if (MUTATION_METHODS.has(method) && !isAuth) {
      notifyDataChanged({ url: reqUrl, method });
    }
    return response;
  },
  (error) => {
    const status = error?.response?.status;
    const reqUrl = error?.config?.url || '';
    const isPublicAuth = PUBLIC_AUTH_PATHS.some((path) => reqUrl.includes(path));
    if (status === 401 && !isPublicAuth && error?.config?.headers?.Authorization) {
      window.dispatchEvent(new Event('kasus:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(error, fallback = 'Terjadi kesalahan. Silakan coba lagi.') {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.code === 'ERR_NETWORK') {
    return 'Tidak dapat terhubung ke server backend (port 5000).';
  }
  return fallback;
}

export function getAssetUrl(path) {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  return `${BACKEND_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

export function formatIDR(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
}
