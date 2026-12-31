import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api';
import { useNotify } from './NotifyContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const notify = useNotify();

  const storeUser = (u) => {
    localStorage.setItem('user', JSON.stringify(u));
    setUser(u);
  };

  const storeToken = (t) => {
    localStorage.setItem('token', t);
    setToken(t);
  };

  const saveSession = (data) => {
    storeToken(data.token);
    storeUser(data.user);
  };

  // Refresh the saved profile (e.g. a picture changed on another device)
  useEffect(() => {
    if (!token) return;
    api.get('/auth/me').then((r) => storeUser(r.data)).catch(() => {});
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    saveSession(data);
  };

  const register = async (form) => {
    const { data } = await api.post('/auth/register', form);
    saveSession(data);
  };

  const updateProfile = async (form) => {
    const { data } = await api.patch('/auth/me', form);
    storeUser(data);
  };

  // Logs out the other devices; this one continues with the new token
  const changePassword = async (currentPassword, newPassword) => {
    const { data } = await api.post('/auth/password', { currentPassword, newPassword });
    storeToken(data.token);
  };

  // Uploads a new profile picture and updates the logged-in user
  const updateAvatar = async (file) => {
    const body = new FormData();
    body.append('avatar', file);
    const { data } = await api.post('/auth/avatar', body);
    storeUser({ ...user, avatarUrl: data.avatarUrl });
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  useEffect(() => {
    const onExpired = () => {
      if (!localStorage.getItem('token')) return;
      logout();
      notify('Your session has expired, please log in again', 'info');
    };
    window.addEventListener('session-expired', onExpired);
    return () => window.removeEventListener('session-expired', onExpired);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, updateProfile, changePassword, updateAvatar }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
