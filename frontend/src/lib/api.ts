import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('spendwise_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = String(error?.config?.url || '');
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register');
    if (status === 401 && !isAuthEndpoint && sessionStorage.getItem('spendwise_token')) {
      sessionStorage.removeItem('spendwise_token');
      window.dispatchEvent(new CustomEvent('spendwise:unauthorized'));
    }
    return Promise.reject(error);
  },
);

export function apiError(err: unknown): string {
  const x = err as { response?: { data?: { message?: string } } };
  return x.response?.data?.message || 'Something went wrong. Please try again.';
}

export default api;
