import { useEffect, useRef, useState } from 'react';
import {
  Box, Paper, List, ListItemButton, ListItemText, ListItemAvatar,
  Typography, TextField, IconButton, Stack, Divider,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import api from '../api';
import { connectSocket } from '../socket';
import UserAvatar from '../components/UserAvatar';
import { useAuth } from '../context/AuthContext';

export default function Messenger() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [convos, setConvos] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const activeRef = useRef(null);
  const bottomRef = useRef(null);

  const nameOf = (id) => users.find((u) => u.id === id)?.username || `User ${id}`;
  const avatarOf = (id) => users.find((u) => u.id === id)?.avatarUrl;
  const loadConvos = () => api.get('/messages/conversations').then((r) => setConvos(r.data));

  // Avoids showing a message twice (the sender gets it from both the HTTP reply and the socket)
  const addMessage = (msg) =>
    setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));

  useEffect(() => {
    api.get('/auth/users').then((r) => setUsers(r.data));
    loadConvos();

    const socket = connectSocket(localStorage.getItem('token'));
    socket.on('message:new', (msg) => {
      if (msg.conversation_id === activeRef.current) addMessage(msg);
      loadConvos();
    });
    return () => socket.disconnect();
  }, []);

  useEffect(() => {
    activeRef.current = active?.id ?? null;
  }, [active]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const openChat = async (conv) => {
    setActive(conv);
    const { data } = await api.get(`/messages/conversations/${conv.id}/messages`);
    setMessages(data);
  };

  const startChat = async (otherUserId) => {
    const { data } = await api.post('/messages/conversations', { userId: otherUserId });
    await loadConvos();
    openChat(data);
  };

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || !active) return;
    const { data } = await api.post(`/messages/conversations/${active.id}/messages`, { content: text });
    setText('');
    addMessage(data);
    loadConvos();
  };

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '300px 1fr' },
        gap: 2,
        p: 2,
        height: 'calc(100vh - 80px)',
      }}
    >
      <Paper variant="outlined" sx={{ overflow: 'auto' }}>
        <Typography variant="subtitle1" sx={{ p: 2, pb: 1 }}>Chats</Typography>
        <List dense>
          {convos.map((c) => (
            <ListItemButton key={c.id} selected={active?.id === c.id} onClick={() => openChat(c)}>
              <ListItemAvatar>
                <UserAvatar name={nameOf(c.otherUserId)} src={avatarOf(c.otherUserId)} />
              </ListItemAvatar>
              <ListItemText
                primary={nameOf(c.otherUserId)}
                secondary={c.lastMessage || 'No messages yet'}
                secondaryTypographyProps={{ noWrap: true }}
              />
            </ListItemButton>
          ))}
        </List>

        <Divider />
        <Typography variant="subtitle2" color="text.secondary" sx={{ p: 2, pb: 1 }}>
          Start a new chat
        </Typography>
        <List dense>
          {users.map((u) => (
            <ListItemButton key={u.id} onClick={() => startChat(u.id)}>
              <ListItemAvatar>
                <UserAvatar name={u.username} src={u.avatarUrl} size={32} />
              </ListItemAvatar>
              <ListItemText primary={u.username} />
            </ListItemButton>
          ))}
        </List>
      </Paper>

      <Paper variant="outlined" sx={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {active ? (
          <>
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
              <UserAvatar name={nameOf(active.otherUserId)} src={avatarOf(active.otherUserId)} size={32} />
              <Typography variant="subtitle1">{nameOf(active.otherUserId)}</Typography>
            </Stack>

            <Box sx={{ flex: 1, overflowY: 'auto', p: 2 }}>
              {messages.map((m) => {
                const mine = m.sender_id === user.id;
                return (
                  <Box key={m.id} sx={{ display: 'flex', justifyContent: mine ? 'flex-end' : 'flex-start', mb: 1 }}>
                    <Box
                      sx={{
                        px: 2,
                        py: 1,
                        maxWidth: '70%',
                        borderRadius: 3,
                        bgcolor: mine ? 'primary.main' : 'grey.200',
                        color: mine ? 'primary.contrastText' : 'text.primary',
                      }}
                    >
                      <Typography variant="body2">{m.content}</Typography>
                    </Box>
                  </Box>
                );
              })}
              <div ref={bottomRef} />
            </Box>

            <Stack component="form" direction="row" spacing={1} p={2} onSubmit={send} sx={{ borderTop: 1, borderColor: 'divider' }}>
              <TextField fullWidth size="small" placeholder="Type a message" value={text} onChange={(e) => setText(e.target.value)} />
              <IconButton type="submit" color="primary" aria-label="Send">
                <SendIcon />
              </IconButton>
            </Stack>
          </>
        ) : (
          <Box m="auto" color="text.secondary">
            <Typography>Pick a chat or start a new one</Typography>
          </Box>
        )}
      </Paper>
    </Box>
  );
}
