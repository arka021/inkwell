import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert, Box, Paper, List, ListItemButton, ListItemText, ListItemAvatar,
  Typography, TextField, IconButton, Stack, Divider,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import api, { errorMessage } from '../api';
import { connectSocket } from '../socket';
import UserAvatar from '../components/UserAvatar';
import { useAuth } from '../context/AuthContext';
import { useNotify } from '../context/NotifyContext';
import { clockTime, longDate, timeAgo } from '../utils/format';

export default function Messenger() {
  const { user } = useAuth();
  const notify = useNotify();
  const [params, setParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [convos, setConvos] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [filter, setFilter] = useState('');
  const [sending, setSending] = useState(false);
  const [offline, setOffline] = useState(false);
  const activeRef = useRef(null);
  const bottomRef = useRef(null);

  const nameOf = (id) => users.find((u) => u.id === id)?.username || `User ${id}`;
  const avatarOf = (id) => users.find((u) => u.id === id)?.avatarUrl;
  const showError = (err) => notify(errorMessage(err), 'error');

  const loadConvos = () => api.get('/messages/conversations').then((r) => setConvos(r.data)).catch(showError);

  const loadMessages = async (convId) => {
    try {
      const { data } = await api.get(`/messages/conversations/${convId}/messages`);
      // Ignore a slow reply if another chat was opened meanwhile
      if (activeRef.current === convId) setMessages(data);
    } catch (err) {
      showError(err);
    }
  };

  // Avoids showing a message twice (the sender gets it from both the HTTP reply and the socket)
  const addMessage = (msg) => {
    if (msg.conversation_id !== activeRef.current) return;
    setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
  };

  const openChat = (conv) => {
    activeRef.current = conv?.id ?? null;
    setActive(conv);
    setMessages([]);
    setText('');
    if (conv) loadMessages(conv.id);
  };

  const startChat = async (otherUserId) => {
    try {
      const { data } = await api.post('/messages/conversations', { userId: otherUserId });
      openChat(data);
      loadConvos();
    } catch (err) {
      showError(err);
    }
  };

  useEffect(() => {
    api.get('/auth/users').then((r) => setUsers(r.data)).catch(showError);

    // The "Message" button on a profile links here with ?user=<id>
    const target = Number(params.get('user'));
    if (target) {
      setParams({}, { replace: true });
      startChat(target);
    }

    const socket = connectSocket(localStorage.getItem('token'));
    // Runs on the first connection and after every reconnection, to fetch anything missed
    socket.on('connect', () => {
      setOffline(false);
      loadConvos();
      if (activeRef.current) loadMessages(activeRef.current);
    });
    socket.on('disconnect', () => setOffline(true));
    socket.on('connect_error', () => setOffline(true));
    socket.on('message:new', (msg) => {
      addMessage(msg);
      loadConvos();
    });
    loadConvos();
    return () => {
      socket.off();
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || !active || sending) return;
    setSending(true);
    try {
      const { data } = await api.post(`/messages/conversations/${active.id}/messages`, { content: text });
      setText('');
      addMessage(data);
      loadConvos();
    } catch (err) {
      showError(err); // the text stays in the box, so nothing is lost
    } finally {
      setSending(false);
    }
  };

  const matches = (id) => nameOf(id).toLowerCase().includes(filter.trim().toLowerCase());
  const shownConvos = convos.filter((c) => matches(c.otherUserId));
  const newPeople = users.filter((u) => matches(u.id) && !convos.some((c) => c.otherUserId === u.id));

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '320px minmax(0, 1fr)' },
        gridTemplateRows: 'minmax(0, 1fr)',
        gap: 2,
        p: { xs: 1, md: 2 },
        height: { xs: 'calc(100dvh - 57px)', sm: 'calc(100dvh - 65px)' },
      }}
    >
      {/* On phones, show either the list or the open chat */}
      <Paper variant="outlined" sx={{ overflow: 'auto', display: { xs: active ? 'none' : 'block', md: 'block' } }}>
        <Box p={2} pb={1}>
          <Typography variant="h6" component="h1" mb={1.5}>Chats</Typography>
          <TextField
            fullWidth
            size="small"
            placeholder="Search people"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            slotProps={{ htmlInput: { 'aria-label': 'Search people' } }}
          />
        </Box>
        <List>
          {shownConvos.map((c) => (
            <ListItemButton key={c.id} selected={active?.id === c.id} onClick={() => openChat(c)}>
              <ListItemAvatar>
                <UserAvatar name={nameOf(c.otherUserId)} src={avatarOf(c.otherUserId)} />
              </ListItemAvatar>
              <ListItemText
                primary={nameOf(c.otherUserId)}
                secondary={c.lastMessage || 'No messages yet'}
                slotProps={{ secondary: { noWrap: true } }}
              />
              {c.lastAt && <Typography variant="caption" color="text.secondary" ml={1}>{timeAgo(c.lastAt)}</Typography>}
            </ListItemButton>
          ))}
        </List>

        {newPeople.length > 0 && (
          <>
            <Divider />
            <Typography variant="subtitle2" color="text.secondary" sx={{ p: 2, pb: 0 }}>Start a new chat</Typography>
            <List dense>
              {newPeople.map((u) => (
                <ListItemButton key={u.id} onClick={() => startChat(u.id)}>
                  <ListItemAvatar><UserAvatar name={u.username} src={u.avatarUrl} size={32} /></ListItemAvatar>
                  <ListItemText primary={u.username} />
                </ListItemButton>
              ))}
            </List>
          </>
        )}
      </Paper>

      <Paper
        variant="outlined"
        sx={{ display: { xs: active ? 'flex' : 'none', md: 'flex' }, flexDirection: 'column', overflow: 'hidden' }}
      >
        {offline && <Alert severity="warning" sx={{ borderRadius: 0 }}>Connection lost. Reconnecting...</Alert>}
        {active ? (
          <>
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ p: 1.5, borderBottom: 1, borderColor: 'divider' }}>
              <IconButton aria-label="Back to chats" onClick={() => openChat(null)} sx={{ display: { md: 'none' } }}>
                <ArrowBackIcon />
              </IconButton>
              <UserAvatar name={nameOf(active.otherUserId)} src={avatarOf(active.otherUserId)} size={36} />
              <Typography variant="subtitle1" fontWeight={600}>{nameOf(active.otherUserId)}</Typography>
            </Stack>

            <Box sx={{ flex: 1, overflowY: 'auto', p: 2 }}>
              {messages.map((m, i) => {
                const mine = m.sender_id === user.id;
                const day = longDate(m.created_at);
                const newDay = i === 0 || longDate(messages[i - 1].created_at) !== day;
                return (
                  <Box key={m.id}>
                    {newDay && (
                      <Typography variant="caption" color="text.secondary" display="block" textAlign="center" my={2}>{day}</Typography>
                    )}
                    <Box sx={{ display: 'flex', justifyContent: mine ? 'flex-end' : 'flex-start', mb: 1 }}>
                      <Box
                        sx={{
                          px: 2,
                          py: 1,
                          maxWidth: '75%',
                          borderRadius: 2,
                          bgcolor: mine ? 'primary.main' : 'action.hover',
                          color: mine ? 'primary.contrastText' : 'text.primary',
                        }}
                      >
                        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{m.content}</Typography>
                        <Typography variant="caption" display="block" textAlign="right" sx={{ opacity: 0.8 }}>
                          {clockTime(m.created_at)}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                );
              })}
              <div ref={bottomRef} />
            </Box>

            <Stack component="form" direction="row" spacing={1} p={1.5} onSubmit={send} sx={{ borderTop: 1, borderColor: 'divider' }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Type a message"
                value={text}
                onChange={(e) => setText(e.target.value)}
                slotProps={{ htmlInput: { maxLength: 5000, 'aria-label': 'Type a message' } }}
              />
              <IconButton type="submit" color="primary" aria-label="Send" disabled={sending || !text.trim()}>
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
