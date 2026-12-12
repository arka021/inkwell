import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turns a stored path like /uploads/abc.jpg into a full URL on the API server
const SERVER_URL = api.defaults.baseURL.replace(/\/api\/?$/, '');
export const fileUrl = (path) => (path ? (/^https?:/.test(path) ? path : SERVER_URL + path) : undefined);

export default api;
