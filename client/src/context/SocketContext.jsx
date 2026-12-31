import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api';
import { connectSocket } from '../socket';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

// One live connection for the whole app: unread badges, notifications, who is online, and chat
export function SocketProvider({ children }) {
  const { token } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(true);
  const [online, setOnline] = useState(() => new Set());
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [notifications, setNotifications] = useState({ unread: 0, items: [] });

  // Failures are ignored here: the badges simply keep their last value
  const loadUnread = useCallback(
    () => api.get('/messages/unread').then((r) => setUnreadMessages(r.data.count)).catch(() => {}),
    []
  );
  const loadNotifications = useCallback(
    () => api.get('/notifications').then((r) => setNotifications(r.data)).catch(() => {}),
    []
  );
  const markNotificationsRead = () =>
    api.post('/notifications/read').then(() => setNotifications((n) => ({ ...n, unread: 0 }))).catch(() => {});

  useEffect(() => {
    if (!token) return;
    const s = connectSocket(token);
    // Runs on the first connection and after every reconnection, to fetch anything missed
    s.on('connect', () => {
      setConnected(true);
      loadUnread();
      loadNotifications();
    });
    s.on('disconnect', () => setConnected(false));
    s.on('connect_error', () => setConnected(false));
    s.on('presence:list', (ids) => setOnline(new Set(ids)));
    s.on('presence', ({ userId, online: isOnline }) =>
      setOnline((prev) => {
        const next = new Set(prev);
        if (isOnline) next.add(userId);
        else next.delete(userId);
        return next;
      })
    );
    s.on('message:new', loadUnread);
    s.on('message:read', loadUnread);
    s.on('message:deleted', loadUnread);
    s.on('notification:new', loadNotifications);
    setSocket(s);

    return () => {
      s.off();
      s.disconnect();
      setSocket(null);
      setConnected(true);
      setOnline(new Set());
      setUnreadMessages(0);
      setNotifications({ unread: 0, items: [] });
    };
  }, [token]);

  return (
    <SocketContext.Provider value={{ socket, connected, online, unreadMessages, notifications, markNotificationsRead }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
