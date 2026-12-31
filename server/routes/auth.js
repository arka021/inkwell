const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const { rateLimit } = require('express-rate-limit');
const { pool } = require('../config/mysql');
const { auth, optionalAuth, signToken } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { sendPasswordReset } = require('../utils/mail');
const { saveUpload, removeUpload } = require('../utils/storage');
const { registrationError, usernameError, passwordError } = require('../utils/validate');

const router = express.Router();

const limiter = (options) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many attempts, please try again in a few minutes' },
    ...options,
  });
// Slows down password guessing: 20 failed attempts per 15 minutes from one address
const authLimiter = limiter({ limit: 20, skipSuccessfulRequests: true });
// Stops the site from being used to flood someone's inbox
const forgotLimiter = limiter({ limit: 5 });

const publicUser = (row) => ({ id: row.id, username: row.username, avatarUrl: row.avatar_url, bio: row.bio });
const hashResetToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// Saves a new password and logs out every device. Returns the new token version.
async function setPassword(req, userId, password) {
  const hash = await bcrypt.hash(password, 10);
  await pool.execute('UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?', [hash, userId]);
  await pool.execute('DELETE FROM password_resets WHERE user_id = ?', [userId]);
  req.app.get('io')?.in(`user:${userId}`).disconnectSockets();
  const [rows] = await pool.execute('SELECT token_version FROM users WHERE id = ?', [userId]);
  return rows[0].token_version;
}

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
    const user = { id: result.insertId, username, avatarUrl: null, bio: '' };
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
  res.json({ token: signToken({ id: row.id, tokenVersion: row.token_version }), user: publicUser(row) });
});

// Emails a reset link. The answer is always the same, so nobody can check who has an account.
router.post('/forgot', forgotLimiter, async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';
  if (!email) return res.status(400).json({ message: 'Email is required' });

  const [rows] = await pool.execute('SELECT id, email FROM users WHERE email = ?', [email]);
  if (rows[0]) {
    const token = crypto.randomBytes(32).toString('hex');
    // Only a hash is stored, so a leaked database cannot be used to reset passwords
    await pool.execute(
      'REPLACE INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR))',
      [rows[0].id, hashResetToken(token)]
    );
    // Not awaited: waiting for the mail server would reveal that the account exists
    sendPasswordReset(rows[0].email, `${process.env.CLIENT_URL}/reset-password#${token}`).catch((err) =>
      console.error('Could not send the reset email', err)
    );
  }
  res.json({ message: 'If that email has an account, a reset link is on its way' });
});

router.post('/reset', authLimiter, async (req, res) => {
  const { token, password } = req.body;
  const error = passwordError(password);
  if (error) return res.status(400).json({ message: error });

  const tokenHash = hashResetToken(String(token || ''));
  const [rows] = await pool.execute('SELECT user_id FROM password_resets WHERE token_hash = ? AND expires_at > NOW()', [tokenHash]);
  // Deleting first makes sure a link works only once
  const [used] = await pool.execute('DELETE FROM password_resets WHERE token_hash = ?', [tokenHash]);
  if (!rows[0] || !used.affectedRows) {
    return res.status(400).json({ message: 'This link has expired or was already used' });
  }
  await setPassword(req, rows[0].user_id, password);
  res.json({ message: 'Password changed, please log in' });
});

// Current user's profile
router.get('/me', auth, async (req, res) => {
  const [rows] = await pool.execute('SELECT * FROM users WHERE id = ?', [req.user.id]);
  res.json(publicUser(rows[0]));
});

router.patch('/me', auth, async (req, res) => {
  const { username, bio } = req.body;
  const error = usernameError(username);
  if (error) return res.status(400).json({ message: error });
  if (typeof bio !== 'string' || bio.trim().length > 300) {
    return res.status(400).json({ message: 'Bio must be 300 characters or fewer' });
  }
  try {
    await pool.execute('UPDATE users SET username = ?, bio = ? WHERE id = ?', [username.trim(), bio.trim(), req.user.id]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'That username is already taken' });
    throw err;
  }
  const [rows] = await pool.execute('SELECT * FROM users WHERE id = ?', [req.user.id]);
  res.json(publicUser(rows[0]));
});

// Change password while logged in. Other devices are logged out; this one gets a new token.
router.post('/password', auth, authLimiter, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const error = passwordError(newPassword);
  if (error) return res.status(400).json({ message: error });
  const [rows] = await pool.execute('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!(await bcrypt.compare(String(currentPassword || ''), rows[0].password_hash))) {
    return res.status(400).json({ message: 'Your current password is wrong' });
  }
  const tokenVersion = await setPassword(req, req.user.id, newPassword);
  res.json({ token: signToken({ id: req.user.id, tokenVersion }) });
});

// Upload or replace your profile picture (form field name: "avatar")
router.post('/avatar', auth, upload.single('avatar'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Please choose an image' });
  const [rows] = await pool.execute('SELECT avatar_url FROM users WHERE id = ?', [req.user.id]);
  const avatarUrl = await saveUpload(req.file);
  await pool.execute('UPDATE users SET avatar_url = ? WHERE id = ?', [avatarUrl, req.user.id]);
  await removeUpload(rows[0]?.avatar_url);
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

// People lists for search, followers and following. isFollowing tells whether the viewer follows them.
async function listPeople(viewerId, where, values) {
  const [rows] = await pool.execute(
    `SELECT u.id, u.username, u.bio, u.avatar_url AS avatarUrl,
       EXISTS(SELECT 1 FROM follows v WHERE v.follower_id = ? AND v.followee_id = u.id) AS isFollowing
     FROM users u ${where} ORDER BY u.username LIMIT 100`,
    [viewerId ?? 0, ...values]
  );
  return rows.map((r) => ({ ...r, isFollowing: !!r.isFollowing }));
}

router.get('/people', auth, async (req, res) => {
  const search = String(req.query.search || '').trim().slice(0, 50);
  const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`; // % and _ are wildcards in LIKE
  res.json(await listPeople(req.user.id, 'WHERE u.id <> ? AND u.username LIKE ?', [req.user.id, pattern]));
});

router.get('/users/:id/followers', optionalAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10) || 0;
  res.json(await listPeople(req.user?.id, 'JOIN follows f ON f.follower_id = u.id WHERE f.followee_id = ?', [id]));
});

router.get('/users/:id/following', optionalAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10) || 0;
  res.json(await listPeople(req.user?.id, 'JOIN follows f ON f.followee_id = u.id WHERE f.follower_id = ?', [id]));
});

// Public profile with follow counts
router.get('/users/:id', optionalAuth, async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT id, username, bio, avatar_url AS avatarUrl, created_at AS createdAt,
       (SELECT COUNT(*) FROM follows WHERE followee_id = u.id) AS followers,
       (SELECT COUNT(*) FROM follows WHERE follower_id = u.id) AS following,
       EXISTS(SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = u.id) AS isFollowing
     FROM users u WHERE id = ?`,
    [req.user?.id ?? 0, parseInt(req.params.id, 10) || 0]
  );
  if (!rows[0]) return res.status(404).json({ message: 'User not found' });
  res.json({ ...rows[0], isFollowing: !!rows[0].isFollowing });
});

module.exports = router;
