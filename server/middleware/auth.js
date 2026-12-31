const jwt = require('jsonwebtoken');
const { pool } = require('../config/mysql');

const signToken = (user) =>
  jwt.sign({ id: user.id, tv: user.tokenVersion || 0 }, process.env.JWT_SECRET, { expiresIn: '7d' });

// Returns { id, username }, or null when the token is not valid any more.
// Changing the password raises token_version, which logs out every older token.
async function verifyToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
  const [rows] = await pool.execute('SELECT username, token_version FROM users WHERE id = ?', [payload.id]);
  if (!rows[0] || rows[0].token_version !== (payload.tv || 0)) return null;
  return { id: payload.id, username: rows[0].username };
}

const bearer = (req) => {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
};

async function auth(req, res, next) {
  const token = bearer(req);
  if (!token) return res.status(401).json({ message: 'Please log in' });
  req.user = await verifyToken(token);
  if (!req.user) return res.status(401).json({ message: 'Session expired, please log in again' });
  next();
}

// For public pages that show a little more to logged-in people
async function optionalAuth(req, res, next) {
  const token = bearer(req);
  req.user = token ? await verifyToken(token) : null;
  next();
}

module.exports = { auth, optionalAuth, verifyToken, signToken };
