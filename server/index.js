require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const { connectMongo } = require('./config/mongo');
const { initMysql } = require('./config/mysql');
const { initPostgres } = require('./config/postgres');
const initSocket = require('./socket');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL } });

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());
app.set('io', io);

app.use('/api/auth', require('./routes/auth'));
app.use('/api/posts', require('./routes/posts'));
app.use('/api/messages', require('./routes/messages'));

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

initSocket(io);

(async () => {
  await connectMongo();
  await initMysql();
  await initPostgres();
  const port = process.env.PORT || 5000;
  server.listen(port, () => console.log(`Server running on http://localhost:${port}`));
})().catch((err) => {
  console.error('Startup failed:', err);
  process.exit(1);
});
