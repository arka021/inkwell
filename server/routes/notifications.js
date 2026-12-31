const express = require('express');
const Notification = require('../models/Notification');
const { getUsersByIds } = require('../config/mysql');
const { auth } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// The latest 30, plus the number not seen yet
router.get('/', async (req, res) => {
  const [items, unread] = await Promise.all([
    Notification.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(30).lean(),
    Notification.countDocuments({ userId: req.user.id, read: false }),
  ]);
  const users = await getUsersByIds(items.map((n) => n.actorId));
  res.json({
    unread,
    items: items.map((n) => ({
      ...n,
      actorName: users.get(n.actorId)?.username ?? 'Someone',
      actorAvatar: users.get(n.actorId)?.avatarUrl ?? null,
    })),
  });
});

router.post('/read', async (req, res) => {
  await Notification.updateMany({ userId: req.user.id, read: false }, { read: true });
  res.json({ unread: 0 });
});

module.exports = router;
