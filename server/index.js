require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const { connectMongo } = require('./config/mongo');
const { initMysql } = require('./config/mysql');
const { initPostgres } = require('./config/postgres');
const initSocket = require('./socket');
const { UPLOAD_DIR } = require('./middleware/upload');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL } });

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());
app.set('io', io);

// Uploaded profile pictures and feed photos
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/posts', require('./routes/posts'));
app.use('/api/feed', require('./routes/feed'));
app.use('/api/messages', require('./routes/messages'));

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((err, req, res, next) => {
  // Upload problems (file too large, wrong field) are the client's fault
  if (err.name === 'MulterError') {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5 MB or smaller' : err.message;
    return res.status(400).json({ message });
  }
  if (!err.status || err.status >= 500) console.error(err);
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
