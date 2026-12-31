const multer = require('multer');

// Accepts one image up to 5 MB, kept in memory until utils/storage.js saves it
module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});
