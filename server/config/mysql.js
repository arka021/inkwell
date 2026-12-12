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

  // Databases created before profile pictures existed need the new column
  const [cols] = await pool.query(
    `SELECT 1 FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'avatar_url'`
  );
  if (cols.length === 0) {
    await pool.query('ALTER TABLE users ADD COLUMN avatar_url VARCHAR(255) NULL');
  }
  console.log('MySQL ready');
}

// Returns a Map of userId -> { username, avatarUrl } for the given ids
async function getUsersByIds(ids) {
  const unique = [...new Set(ids.filter((id) => Number.isInteger(id)))];
  if (unique.length === 0) return new Map();
  const [rows] = await pool.query('SELECT id, username, avatar_url FROM users WHERE id IN (?)', [unique]);
  return new Map(rows.map((r) => [r.id, { username: r.username, avatarUrl: r.avatar_url }]));
}

module.exports = { pool, initMysql, getUsersByIds };
