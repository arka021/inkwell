const express = require('express');
const { pool, getUsersByIds } = require('../config/mysql');
const { auth } = require('../middleware/auth');
const { addNotification, removeNotifications } = require('../utils/notifications');

const router = express.Router();
router.use(auth);

router.put('/:id', async (req, res) => {
  const other = Number(req.params.id);
  if (!Number.isInteger(other) || other === req.user.id) return res.status(400).json({ message: 'Invalid user' });
  if (!(await getUsersByIds([other])).has(other)) return res.status(404).json({ message: 'User not found' });

  const [result] = await pool.execute('INSERT IGNORE INTO follows (follower_id, followee_id) VALUES (?, ?)', [req.user.id, other]);
  if (result.affectedRows) {
    await addNotification(req.app.get('io'), { userId: other, actorId: req.user.id, type: 'follow' });
  }
  res.json({ isFollowing: true });
});

router.delete('/:id', async (req, res) => {
  const other = Number(req.params.id) || 0;
  await pool.execute('DELETE FROM follows WHERE follower_id = ? AND followee_id = ?', [req.user.id, other]);
  await removeNotifications({ userId: other, actorId: req.user.id, type: 'follow' });
  res.json({ isFollowing: false });
});

module.exports = router;
