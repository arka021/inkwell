import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert, Badge, Box, Paper, List, ListItemButton, ListItemText, ListItemAvatar,
  Typography, TextField, IconButton, Stack, Divider,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import api, { errorMessage, fileUrl } from '../api';
import UserAvatar from '../components/UserAvatar';
import { useAuth } from '../context/AuthContext';
import { useNotify } from '../context/NotifyContext';
import { useSocket } from '../context/SocketContext';
import { clockTime, IMAGE_TYPES, imageError, longDate, timeAgo } from '../utils/format';

// Profile picture with a green dot while the person is online
function PresenceAvatar({ online, ...props }) {
  return (
    <Badge
      overlap="circular"
      variant="dot"
      color="success"
      invisible={!online}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
    >
      <UserAvatar {...props} />
    </Badge>
  );
}

export default function Messenger() {
  const { socket, connected, online } = useSocket();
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
  const [typingIn, setTypingIn] = useState(null); // conversation where the other person is typing
  const typingTimer = useRef(null);
  const lastTyping = useRef(0);
  const fileInput = useRef(null);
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
      if (activeRef.current !== convId) return;
      setMessages(data);
      markRead();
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

    loadConvos();
  }, []);

  // Tell the server the open chat was seen, but only while this tab is visible
  const markRead = () => {
    const id = activeRef.current;
    if (id && document.visibilityState === 'visible') {
      api.post(`/messages/conversations/${id}/read`).catch(() => {});
    }
  };

  useEffect(() => {
    if (!socket) return;
    const refresh = () => {
      loadConvos();
      if (activeRef.current) loadMessages(activeRef.current);
    };
    const onMessage = (msg) => {
      addMessage(msg);
      if (msg.sender_id !== user.id && msg.conversation_id === activeRef.current) {
        setTypingIn(null);
        markRead();
      }
      loadConvos();
    };
    const onTyping = ({ conversationId }) => {
      setTypingIn(conversationId);
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setTypingIn(null), 3000);
    };
    socket.on('connect', refresh); // fetch anything missed while offline
    socket.on('message:new', onMessage);
    socket.on('message:read', loadConvos);
    socket.on('typing', onTyping);
    document.addEventListener('visibilitychange', markRead);
    return () => {
      socket.off('connect', refresh);
      socket.off('message:new', onMessage);
      socket.off('message:read', loadConvos);
      socket.off('typing', onTyping);
      document.removeEventListener('visibilitychange', markRead);
      clearTimeout(typingTimer.current);
    };
  }, [socket]);

  const otherReadId = convos.find((c) => c.id === active?.id)?.otherReadId ?? 0;
  const scrollToEnd = () => {
    // Braces matter: newer browsers return a promise here, which React would treat as a cleanup function
    bottomRef.current?.scrollIntoView({ block: 'nearest' });
  };
  useEffect(scrollToEnd, [messages, otherReadId]);

  const post = async (body) => {
    setSending(true);
    try {
      const { data } = await api.post(`/messages/conversations/${active.id}/messages`, body);
      addMessage(data);
      loadConvos();
      return true;
    } catch (err) {
      showError(err); // the text stays in the box, so nothing is lost
      return false;
    } finally {
      setSending(false);
    }
  };

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || !active || sending) return;
    if (await post({ content: text })) setText('');
  };

  const sendPhoto = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const problem = imageError(file);
    if (problem) return notify(problem, 'error');
    const body = new FormData();
    body.append('image', file);
    await post(body);
  };

  const type = (value) => {
    setText(value);
    // At most one "typing" signal every 2 seconds
    if (value && Date.now() - lastTyping.current > 2000) {
      lastTyping.current = Date.now();
      socket?.emit('typing', active.id);
    }
  };

  const lastSeenId = messages.filter((m) => m.sender_id === user.id && m.id <= otherReadId).at(-1)?.id;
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
                <PresenceAvatar online={online.has(c.otherUserId)} name={nameOf(c.otherUserId)} src={avatarOf(c.otherUserId)} />
              </ListItemAvatar>
              <ListItemText
                primary={nameOf(c.otherUserId)}
                secondary={typingIn === c.id ? 'Typing...' : c.lastMessage || 'No messages yet'}
                slotProps={{
                  primary: { fontWeight: c.unread ? 700 : 400 },
                  secondary: { noWrap: true, fontWeight: c.unread ? 600 : 400 },
                }}
              />
              <Stack alignItems="flex-end" ml={1} spacing={1}>
                {c.lastAt && <Typography variant="caption" color="text.secondary">{timeAgo(c.lastAt)}</Typography>}
                {c.unread > 0 && <Badge badgeContent={c.unread} color="secondary" sx={{ mr: 1.25, mb: 1 }} />}
              </Stack>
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
                  <ListItemAvatar><PresenceAvatar online={online.has(u.id)} name={u.username} src={u.avatarUrl} size={32} /></ListItemAvatar>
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
        {!connected && <Alert severity="warning" sx={{ borderRadius: 0 }}>Connection lost. Reconnecting...</Alert>}
        {active ? (
          <>
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ p: 1.5, borderBottom: 1, borderColor: 'divider' }}>
              <IconButton aria-label="Back to chats" onClick={() => openChat(null)} sx={{ display: { md: 'none' } }}>
                <ArrowBackIcon />
              </IconButton>
              <PresenceAvatar online={online.has(active.otherUserId)} name={nameOf(active.otherUserId)} src={avatarOf(active.otherUserId)} size={36} />
              <Box>
                <Typography variant="subtitle1" fontWeight={600} lineHeight={1.3}>{nameOf(active.otherUserId)}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {typingIn === active.id ? 'Typing...' : online.has(active.otherUserId) ? 'Online' : 'Offline'}
                </Typography>
              </Box>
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
                        {m.image_url && (
                          <a href={fileUrl(m.image_url)} target="_blank" rel="noreferrer">
                            <Box
                              component="img"
                              src={fileUrl(m.image_url)}
                              alt="Photo"
                              onLoad={scrollToEnd}
                              sx={{ display: 'block', maxWidth: '100%', maxHeight: 280, borderRadius: 1, my: 0.5 }}
                            />
                          </a>
                        )}
                        {m.content && <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{m.content}</Typography>}
                        <Typography variant="caption" display="block" textAlign="right" sx={{ opacity: 0.8 }}>
                          {clockTime(m.created_at)}
                        </Typography>
                      </Box>
                    </Box>
                    {m.id === lastSeenId && (
                      <Typography variant="caption" color="text.secondary" display="block" textAlign="right" mb={1}>Seen</Typography>
                    )}
                  </Box>
                );
              })}
              <div ref={bottomRef} />
            </Box>

            <Stack component="form" direction="row" spacing={1} p={1.5} onSubmit={send} sx={{ borderTop: 1, borderColor: 'divider' }}>
              <IconButton aria-label="Send a photo" onClick={() => fileInput.current.click()} disabled={sending}>
                <PhotoLibraryIcon />
              </IconButton>
              <input ref={fileInput} type="file" accept={IMAGE_TYPES} hidden onChange={sendPhoto} />
              <TextField
                fullWidth
                size="small"
                placeholder="Type a message"
                value={text}
                onChange={(e) => type(e.target.value)}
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
