const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { UPLOAD_DIR } = require('./middleware/upload');
const { notFound, errorHandler } = require('./middleware/errors');

// Builds the Express app. Kept apart from index.js so tests can use it without databases.
function createApp() {
  const app = express();

  // The client runs on another origin, so it must be allowed to load uploaded images
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: process.env.CLIENT_URL }));
  app.use(express.json({ limit: '1mb' }));
  app.use((req, res, next) => {
    req.body ??= {}; // Express 5 leaves it undefined when no body is sent
    next();
  });

  // Uploaded profile pictures and feed photos
  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/posts', require('./routes/posts'));
  app.use('/api/feed', require('./routes/feed'));
  app.use('/api/messages', require('./routes/messages'));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = createApp;
