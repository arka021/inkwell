const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const { pool } = require('../config/mysql');
const auth = require('../middleware/auth');
const { upload, publicPath, removeUpload } = require('../middleware/upload');
const { registrationError } = require('../utils/validate');

const router = express.Router();

// Slows down password guessing: 20 failed attempts per 15 minutes from one address
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many attempts, please try again in a few minutes' },
});

const signToken = (user) =>
  jwt.sign({ id: user.id, username: user.username }, process.env.JWT_SECRET, { expiresIn: '7d' });

router.post('/register', authLimiter, async (req, res) => {
  const error = registrationError(req.body);
  if (error) return res.status(400).json({ message: error });
  const username = req.body.username.trim();
  const email = req.body.email.trim();
  try {
    const hash = await bcrypt.hash(req.body.password, 10);
    const [result] = await pool.execute(
      'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
      [username, email, hash]
    );
    const user = { id: result.insertId, username, avatarUrl: null };
    res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'That username or email is already taken' });
    }
    throw err;
  }
});

router.post('/login', authLimiter, async (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: 'Email and password are required' });
  }
  const [rows] = await pool.execute('SELECT * FROM users WHERE email = ?', [email.trim()]);
  const row = rows[0];
  if (!row || !(await bcrypt.compare(password, row.password_hash))) {
    return res.status(401).json({ message: 'Wrong email or password' });
  }
  const user = { id: row.id, username: row.username, avatarUrl: row.avatar_url };
  res.json({ token: signToken(user), user });
});

// Current user's profile (used to refresh the avatar after login)
router.get('/me', auth, async (req, res) => {
  const [rows] = await pool.execute('SELECT id, username, avatar_url FROM users WHERE id = ?', [req.user.id]);
  if (!rows[0]) return res.status(404).json({ message: 'User not found' });
  res.json({ id: rows[0].id, username: rows[0].username, avatarUrl: rows[0].avatar_url });
});

// Upload or replace your profile picture (form field name: "avatar")
router.post('/avatar', auth, upload.single('avatar'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Please choose an image' });
  const [rows] = await pool.execute('SELECT avatar_url FROM users WHERE id = ?', [req.user.id]);
  const avatarUrl = publicPath(req.file);
  await pool.execute('UPDATE users SET avatar_url = ? WHERE id = ?', [avatarUrl, req.user.id]);
  removeUpload(rows[0]?.avatar_url);
  res.json({ avatarUrl });
});

// Used by the messenger to list people you can chat with
router.get('/users', auth, async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT id, username, avatar_url AS avatarUrl FROM users WHERE id <> ? ORDER BY username',
    [req.user.id]
  );
  res.json(rows);
});

// Public profile: name and picture of one user
router.get('/users/:id', async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT id, username, avatar_url AS avatarUrl, created_at AS createdAt FROM users WHERE id = ?',
    [parseInt(req.params.id, 10) || 0]
  );
  if (!rows[0]) return res.status(404).json({ message: 'User not found' });
  res.json(rows[0]);
});

module.exports = router;
