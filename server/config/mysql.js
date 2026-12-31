const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST,
  port: process.env.MYSQL_PORT,
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DB,
  waitForConnections: true,
  connectionLimit: 10,
  allowPublicKeyRetrieval: true
});

async function addColumn(name, definition) {
  const [cols] = await pool.query(
    `SELECT 1 FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = ?`,
    [name]
  );
  if (cols.length === 0) await pool.query(`ALTER TABLE users ADD COLUMN ${name} ${definition}`);
}

async function initMysql() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(50) NOT NULL UNIQUE,
      email VARCHAR(120) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      avatar_url VARCHAR(255) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Columns added after the first version; older databases get them here
  await addColumn('avatar_url', 'VARCHAR(255) NULL');
  await addColumn('bio', "VARCHAR(300) NOT NULL DEFAULT ''");
  await addColumn('token_version', 'INT NOT NULL DEFAULT 0');

  await pool.query(`
    CREATE TABLE IF NOT EXISTS password_resets (
      user_id INT PRIMARY KEY,
      token_hash CHAR(64) NOT NULL UNIQUE,
      expires_at DATETIME NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS follows (
      follower_id INT NOT NULL,
      followee_id INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (follower_id, followee_id),
      FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (followee_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
  // post_id is the MongoDB id of the story
  await pool.query(`
    CREATE TABLE IF NOT EXISTS saved_stories (
      user_id INT NOT NULL,
      post_id CHAR(24) NOT NULL,
      created_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
      PRIMARY KEY (user_id, post_id),
      INDEX idx_saved_post (post_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
  console.log('MySQL ready');
}

// Returns a Map of userId -> { username, avatarUrl } for the given ids
async function getUsersByIds(ids) {
  const unique = [...new Set(ids.filter((id) => Number.isInteger(id)))];
  if (unique.length === 0) return new Map();
  const [rows] = await pool.query('SELECT id, username, avatar_url FROM users WHERE id IN (?)', [unique]);
  return new Map(rows.map((r) => [r.id, { username: r.username, avatarUrl: r.avatar_url }]));
}

async function getFollowingIds(userId) {
  const [rows] = await pool.execute('SELECT followee_id FROM follows WHERE follower_id = ?', [userId]);
  return rows.map((r) => r.followee_id);
}

module.exports = { pool, initMysql, getUsersByIds, getFollowingIds };
