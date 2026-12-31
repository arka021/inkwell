const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.PG_HOST,
  port: process.env.PG_PORT,
  user: process.env.PG_USER,
  password: process.env.PG_PASSWORD,
  database: process.env.PG_DB,
});

async function initPostgres() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS conversations (
      id SERIAL PRIMARY KEY,
      user_a INT NOT NULL,
      user_b INT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (user_a, user_b)
    );
    CREATE TABLE IF NOT EXISTS messages (
      id SERIAL PRIMARY KEY,
      conversation_id INT REFERENCES conversations(id) ON DELETE CASCADE,
      sender_id INT NOT NULL,
      content TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    ALTER TABLE messages ADD COLUMN IF NOT EXISTS image_url TEXT;
    CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages (conversation_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_messages_conv_id ON messages (conversation_id, id);

    -- a_read_id / b_read_id: the last message each participant has seen.
    -- Messages from before this feature count as seen.
    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = current_schema() AND table_name = 'conversations' AND column_name = 'a_read_id'
      ) THEN
        ALTER TABLE conversations ADD COLUMN a_read_id INT NOT NULL DEFAULT 0, ADD COLUMN b_read_id INT NOT NULL DEFAULT 0;
        UPDATE conversations c SET a_read_id = m.last_id, b_read_id = m.last_id
        FROM (SELECT conversation_id, MAX(id) AS last_id FROM messages GROUP BY conversation_id) m
        WHERE m.conversation_id = c.id;
      END IF;
    END $$;
  `);
  console.log('PostgreSQL ready');
}

// Returns the conversation only if the user is one of its two participants
async function findConversation(id, userId) {
  const { rows } = await pool.query(
    'SELECT * FROM conversations WHERE id = $1 AND (user_a = $2 OR user_b = $2)',
    [id, userId]
  );
  return rows[0];
}

const isPgId = (id) => /^\d+$/.test(String(id)) && Number(id) <= 2147483647;

module.exports = { pool, initPostgres, findConversation, isPgId };
