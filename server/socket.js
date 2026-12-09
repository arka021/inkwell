const jwt = require('jsonwebtoken');

module.exports = function initSocket(io) {
  io.use((socket, next) => {
    try {
      socket.user = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET);
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    // Each user gets a private room; messages are sent to the rooms of both participants.
    socket.join(`user:${socket.user.id}`);
  });
};
