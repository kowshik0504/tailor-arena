import axios from 'axios';

const rawApiUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim() || '';
export const API_ORIGIN = rawApiUrl ? rawApiUrl.replace(/\/+$/, '') : '';
export const API_BASE_URL = API_ORIGIN ? `${API_ORIGIN}/api` : '/api';

export function apiUrl(path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${clean}`;
}

export function assetUrl(rawPath?: string | null): string {
  if (!rawPath) return '';
  if (/^(https?:|data:|blob:)/i.test(rawPath)) return rawPath;
  const normalized = rawPath.replace(/\\/g, '/');
  const uploadsIdx = normalized.indexOf('uploads/');
  const relative =
    uploadsIdx !== -1
      ? `/${normalized.slice(uploadsIdx)}`
      : normalized.startsWith('/')
        ? normalized
        : `/${normalized}`;
  return API_ORIGIN ? `${API_ORIGIN}${relative}` : relative;
}

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token =
    typeof window !== 'undefined'
      ? sessionStorage.getItem('tailorarena_token') || localStorage.getItem('tailorarena_token')
      : null;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('tailorarena_user');
        sessionStorage.removeItem('tailorarena_token');
        localStorage.removeItem('tailorarena_user');
        localStorage.removeItem('tailorarena_token');
        if (
          window.location.pathname !== '/' &&
          window.location.pathname !== '/login' &&
          window.location.pathname !== '/signup' &&
          window.location.pathname !== '/customer-signup' &&
          window.location.pathname !== '/forgot-password'
        ) {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
