const express = require('express');
const { pool, findConversation, isPgId } = require('../config/postgres');
const { getUsersByIds } = require('../config/mysql');
const { auth } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { saveUpload, removeUpload } = require('../utils/storage');

const router = express.Router();
const MAX_MESSAGE_LENGTH = 5000;
const PAGE_SIZE = 50;

// Messages from the other person that $1 has not seen yet
const UNREAD = `m.conversation_id = c.id AND m.sender_id <> $1
  AND m.id > CASE WHEN c.user_a = $1 THEN c.a_read_id ELSE c.b_read_id END`;

router.use(auth);
router.param('id', async (req, res, next, id) => {
  req.conv = isPgId(id) ? await findConversation(id, req.user.id) : null;
  if (!req.conv) return res.status(404).json({ message: 'Conversation not found' });
  next();
});

const toBoth = (req, conv) => req.app.get('io').to(`user:${conv.user_a}`).to(`user:${conv.user_b}`);

// Total unread messages, for the navbar badge
router.get('/unread', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS count FROM conversations c JOIN messages m ON ${UNREAD}
     WHERE c.user_a = $1 OR c.user_b = $1`,
    [req.user.id]
  );
  res.json({ count: rows[0].count });
});

router.get('/conversations', async (req, res) => {
  const me = req.user.id;
  const { rows } = await pool.query(
    `SELECT c.*, l.content AS last_message, l.image_url AS last_image, l.created_at AS last_at,
       (SELECT COUNT(*)::int FROM messages m WHERE ${UNREAD}) AS unread
     FROM conversations c
     LEFT JOIN LATERAL (
       SELECT content, image_url, created_at FROM messages
       WHERE conversation_id = c.id ORDER BY id DESC LIMIT 1
     ) l ON true
     WHERE c.user_a = $1 OR c.user_b = $1
     ORDER BY last_at DESC NULLS LAST`,
    [me]
  );
  res.json(
    rows.map((r) => ({
      id: r.id,
      otherUserId: r.user_a === me ? r.user_b : r.user_a,
      otherReadId: r.user_a === me ? r.b_read_id : r.a_read_id,
      lastMessage: r.last_message || (r.last_image ? 'Photo' : null),
      lastAt: r.last_at,
      unread: r.unread,
    }))
  );
});

// Open the chat with another user, creating it if needed
router.post('/conversations', async (req, res) => {
  const me = req.user.id;
  const other = Number(req.body.userId);
  if (!Number.isInteger(other) || other < 1 || other === me) {
    return res.status(400).json({ message: 'Invalid user' });
  }
  if (!(await getUsersByIds([other])).has(other)) {
    return res.status(404).json({ message: 'User not found' });
  }

  const [a, b] = [Math.min(me, other), Math.max(me, other)];
  const { rows } = await pool.query(
    `INSERT INTO conversations (user_a, user_b) VALUES ($1, $2)
     ON CONFLICT (user_a, user_b) DO UPDATE SET user_a = EXCLUDED.user_a
     RETURNING id`,
    [a, b]
  );
  res.status(201).json({ id: rows[0].id, otherUserId: other });
});

// The latest 50 messages, oldest first. ?before=<message id> returns the 50 before that one.
router.get('/conversations/:id/messages', async (req, res) => {
  const before = isPgId(req.query.before) ? Number(req.query.before) : 2147483647;
  const { rows } = await pool.query(
    'SELECT * FROM messages WHERE conversation_id = $1 AND id < $2 ORDER BY id DESC LIMIT $3',
    [req.conv.id, before, PAGE_SIZE]
  );
  res.json(rows.reverse());
});

// Send text (JSON or form field "content") and/or a photo (form field "image")
router.post('/conversations/:id/messages', upload.single('image'), async (req, res) => {
  const { conv } = req;
  const content = String(req.body?.content || '').trim();
  if (!content && !req.file) return res.status(400).json({ message: 'Message cannot be empty' });
  if (content.length > MAX_MESSAGE_LENGTH) return res.status(400).json({ message: 'Message is too long' });

  const imageUrl = await saveUpload(req.file);
  let message;
  try {
    const { rows } = await pool.query(
      'INSERT INTO messages (conversation_id, sender_id, content, image_url) VALUES ($1, $2, $3, $4) RETURNING *',
      [conv.id, req.user.id, content, imageUrl]
    );
    message = rows[0];
  } catch (err) {
    await removeUpload(imageUrl);
    throw err;
  }

  // Push the message in real time to both participants
  toBoth(req, conv).emit('message:new', message);
  res.status(201).json(message);
});

// Unsend: removes your own message for both people
router.delete('/conversations/:id/messages/:messageId', async (req, res) => {
  const { conv } = req;
  const { messageId } = req.params;
  const { rows } = isPgId(messageId)
    ? await pool.query(
        'DELETE FROM messages WHERE id = $1 AND conversation_id = $2 AND sender_id = $3 RETURNING id, image_url',
        [messageId, conv.id, req.user.id]
      )
    : { rows: [] };
  if (!rows[0]) return res.status(404).json({ message: 'Message not found' });
  await removeUpload(rows[0].image_url);
  toBoth(req, conv).emit('message:deleted', { id: rows[0].id, conversationId: conv.id });
  res.json({ message: 'Message deleted' });
});

// Marks everything in the chat as seen
router.post('/conversations/:id/read', async (req, res) => {
  const { conv } = req;
  const column = conv.user_a === req.user.id ? 'a_read_id' : 'b_read_id';
  const { rows } = await pool.query(
    `UPDATE conversations SET ${column} = GREATEST(${column},
       (SELECT COALESCE(MAX(id), 0) FROM messages WHERE conversation_id = $1))
     WHERE id = $1 RETURNING ${column} AS last`,
    [conv.id]
  );
  const read = { conversationId: conv.id, userId: req.user.id, lastReadId: rows[0].last };
  if (read.lastReadId !== conv[column]) toBoth(req, conv).emit('message:read', read);
  res.json(read);
});

module.exports = router;
