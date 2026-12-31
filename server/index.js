require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const createApp = require('./app');
const { connectMongo } = require('./config/mongo');
const { initMysql, pool: mysqlPool } = require('./config/mysql');
const { initPostgres, pool: pgPool } = require('./config/postgres');
const Post = require('./models/Post');
const initSocket = require('./socket');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is not set. Copy .env.example to .env and fill it in.');
  process.exit(1);
}
if (process.env.JWT_SECRET === 'change_this_to_a_long_random_string') {
  console.warn('WARNING: JWT_SECRET is still the example value. Change it before going live.');
}

const app = createApp();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL } });
app.set('io', io);
initSocket(io);

// Finish open requests and close the databases when Docker or Ctrl+C stops the server
let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  console.log('Shutting down...');
  setTimeout(() => process.exit(1), 8000).unref();
  await io.close(); // also closes the HTTP server
  await Promise.allSettled([mongoose.disconnect(), mysqlPool.end(), pgPool.end()]);
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

(async () => {
  await connectMongo();
  await Post.upgradeOldPosts();
  await initMysql();
  await initPostgres();
  const port = process.env.PORT || 5000;
  server.listen(port, () => console.log(`Server running on http://localhost:${port}`));
})().catch((err) => {
  console.error('Startup failed:', err);
  process.exit(1);
});
