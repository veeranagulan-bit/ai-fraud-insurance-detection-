import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://ai-fraud-insurance-detection-1.onrender.com';

export const client = axios.create({
  baseURL: BASE_URL,
  timeout: 20000,
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('fraudintel_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('fraudintel_token');
      localStorage.removeItem('fraudintel_user');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

/** Friendly, non-technical error message for any Axios/network error. */
export function friendlyError(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    if (!err.response) return 'Unable to reach the server. Check your connection and try again.';
    const status = err.response.status;
    const detail = (err.response.data as any)?.detail;
    if (typeof detail === 'string') return detail;
    if (status === 404) return 'The requested item could not be found.';
    if (status === 401) return 'Your session has expired. Please log in again.';
    if (status === 403) return 'You do not have permission to do that.';
    if (status >= 500) return 'The server ran into a problem. Please try again.';
  }
  return fallback;
}

export { BASE_URL };
