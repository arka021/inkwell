const { verifyToken } = require('./middleware/auth');
const { findConversation, isPgId } = require('./config/postgres');

module.exports = function initSocket(io) {
  io.use(async (socket, next) => {
    try {
      socket.user = await verifyToken(socket.handshake.auth.token);
      next(socket.user ? undefined : new Error('Unauthorized'));
    } catch (err) {
      next(err);
    }
  });

  const isOnline = (id) => io.sockets.adapter.rooms.has(`user:${id}`);

  io.on('connection', (socket) => {
    const { id } = socket.user;
    const wasOnline = isOnline(id);
    // Each user gets a private room; messages are sent to the rooms of both participants.
    socket.join(`user:${id}`);
    if (!wasOnline) socket.broadcast.emit('presence', { userId: id, online: true });

    const online = [...io.sockets.adapter.rooms.keys()]
      .filter((room) => room.startsWith('user:'))
      .map((room) => Number(room.slice(5)));
    socket.emit('presence:list', online);

    // "Typing..." goes only to the other person in the chat
    const others = new Map(); // conversation id -> the other user's id
    socket.on('typing', async (conversationId) => {
      try {
        if (!isPgId(conversationId)) return;
        const convId = Number(conversationId);
        if (!others.has(convId)) {
          const conv = await findConversation(convId, id);
          if (!conv) return;
          others.set(convId, conv.user_a === id ? conv.user_b : conv.user_a);
        }
        io.to(`user:${others.get(convId)}`).emit('typing', { conversationId: convId });
      } catch (err) {
        console.error('Typing event failed', err);
      }
    });

    socket.on('disconnect', () => {
      if (!isOnline(id)) io.emit('presence', { userId: id, online: false }); // last tab closed
    });
  });
};
