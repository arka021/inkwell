const Notification = require('../models/Notification');

// A failed notification must never break the like, comment or follow that caused it
const logged = (promise) => promise.catch((err) => console.error('Notification failed', err));

// data: { userId, actorId, type, postKind, postId, commentId }
function addNotification(io, data) {
  if (data.userId === data.actorId) return;
  return logged((async () => {
    await Notification.create(data);
    io?.to(`user:${data.userId}`).emit('notification:new');
  })());
}

const removeNotifications = (filter) => logged(Notification.deleteMany(filter));

module.exports = { addNotification, removeNotifications };
