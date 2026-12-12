const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (req, file, cb) => cb(null, crypto.randomUUID() + EXTENSIONS[file.mimetype]),
});

// Accepts one image (jpg, png, gif, webp) up to 5 MB
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (EXTENSIONS[file.mimetype]) return cb(null, true);
    const err = new Error('Only JPG, PNG, GIF or WEBP images are allowed');
    err.status = 400;
    cb(err);
  },
});

// Path the client uses to load a stored file, e.g. /uploads/abc.jpg
const publicPath = (file) => (file ? `/uploads/${file.filename}` : null);

// Removes a previously stored upload; ignores missing files
function removeUpload(urlPath) {
  if (!urlPath || !urlPath.startsWith('/uploads/')) return;
  fs.unlink(path.join(UPLOAD_DIR, path.basename(urlPath)), () => {});
}

module.exports = { upload, publicPath, removeUpload, UPLOAD_DIR };
