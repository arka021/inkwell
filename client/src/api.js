import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// When the session has expired, tell AuthContext to log out
api.interceptors.response.use(undefined, (err) => {
  const isLogin = err.config?.url?.startsWith('/auth/login');
  if (err.response?.status === 401 && !isLogin) window.dispatchEvent(new Event('session-expired'));
  return Promise.reject(err);
});

export const errorMessage = (err, fallback = 'Something went wrong, please try again') =>
  err.response?.data?.message || fallback;

// Turns a stored path like /uploads/abc.jpg into a full URL on the API server
const SERVER_URL = api.defaults.baseURL.replace(/\/api\/?$/, '');
export const fileUrl = (path) => (path ? (/^https?:/.test(path) ? path : SERVER_URL + path) : undefined);

export default api;
