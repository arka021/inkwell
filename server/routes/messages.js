const express = require('express');
const { pool } = require('../config/postgres');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// Returns the conversation only if the current user is one of its two participants
async function findMyConversation(id, userId) {
  const { rows } = await pool.query(
    'SELECT * FROM conversations WHERE id = $1 AND (user_a = $2 OR user_b = $2)',
    [id, userId]
  );
  return rows[0];
}

router.get('/conversations', async (req, res) => {
  const me = req.user.id;
  const { rows } = await pool.query(
    `SELECT c.id, c.user_a, c.user_b, m.content AS last_message, m.created_at AS last_at
     FROM conversations c
     LEFT JOIN LATERAL (
       SELECT content, created_at FROM messages
       WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1
     ) m ON true
     WHERE c.user_a = $1 OR c.user_b = $1
     ORDER BY last_at DESC NULLS LAST`,
    [me]
  );
  res.json(
    rows.map((r) => ({
      id: r.id,
      otherUserId: r.user_a === me ? r.user_b : r.user_a,
      lastMessage: r.last_message,
      lastAt: r.last_at,
    }))
  );
});

// Open the chat with another user, creating it if needed
router.post('/conversations', async (req, res) => {
  const me = req.user.id;
  const other = Number(req.body.userId);
  if (!other || other === me) return res.status(400).json({ message: 'Invalid user' });

  const [a, b] = [Math.min(me, other), Math.max(me, other)];
  const { rows } = await pool.query(
    `INSERT INTO conversations (user_a, user_b) VALUES ($1, $2)
     ON CONFLICT (user_a, user_b) DO UPDATE SET user_a = EXCLUDED.user_a
     RETURNING id`,
    [a, b]
  );
  res.status(201).json({ id: rows[0].id, otherUserId: other });
});

router.get('/conversations/:id/messages', async (req, res) => {
  const conv = await findMyConversation(req.params.id, req.user.id);
  if (!conv) return res.status(404).json({ message: 'Conversation not found' });

  const { rows } = await pool.query(
    'SELECT * FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC LIMIT 200',
    [conv.id]
  );
  res.json(rows);
});

router.post('/conversations/:id/messages', async (req, res) => {
  const conv = await findMyConversation(req.params.id, req.user.id);
  if (!conv) return res.status(404).json({ message: 'Conversation not found' });

  const content = (req.body.content || '').trim();
  if (!content) return res.status(400).json({ message: 'Message cannot be empty' });

  const { rows } = await pool.query(
    'INSERT INTO messages (conversation_id, sender_id, content) VALUES ($1, $2, $3) RETURNING *',
    [conv.id, req.user.id, content]
  );
  const message = rows[0];

  // Push the message in real time to both participants
  req.app
    .get('io')
    .to(`user:${conv.user_a}`)
    .to(`user:${conv.user_b}`)
    .emit('message:new', message);

  res.status(201).json(message);
});

module.exports = router;
