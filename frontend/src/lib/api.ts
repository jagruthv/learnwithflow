import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  timeout: 20000, // 20s — generous for Piston code execution
});

// ── Request: attach JWT ─────────────────────────────────────────────────────
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('lwf_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Response: handle 401 gracefully ────────────────────────────────────────
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (
      err.response?.status === 401 &&
      typeof window !== 'undefined' &&
      !window.location.pathname.startsWith('/login') // don't redirect if already there
    ) {
      localStorage.removeItem('lwf_token');
      localStorage.removeItem('lwf_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
