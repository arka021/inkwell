import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api';
import { useNotify } from './NotifyContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));

  const notify = useNotify();

  const storeUser = (u) => {
    localStorage.setItem('user', JSON.stringify(u));
    setUser(u);
  };

  const saveSession = ({ token, user }) => {
    localStorage.setItem('token', token);
    storeUser(user);
  };

  // Refresh the saved profile (e.g. a picture changed on another device)
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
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
    <AuthContext.Provider value={{ user, login, register, logout, updateAvatar }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
