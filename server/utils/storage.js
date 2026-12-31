const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

// Images go to S3-compatible storage (AWS S3, Cloudflare R2...) when S3_BUCKET is set,
// otherwise to the uploads folder on this server.
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const CONTENT_TYPES = { '.jpg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp' };

let client;
function s3() {
  if (!client) {
    const { S3Client } = require('@aws-sdk/client-s3');
    client = new S3Client({
      region: process.env.S3_REGION || 'auto',
      endpoint: process.env.S3_ENDPOINT || undefined,
      credentials: { accessKeyId: process.env.S3_ACCESS_KEY, secretAccessKey: process.env.S3_SECRET_KEY },
    });
  }
  return client;
}
const publicBase = () => (process.env.S3_PUBLIC_URL || '').replace(/\/$/, '');

// Finds the real type from the first bytes; the type sent by the browser can be faked
function imageExtension(buffer) {
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return '.jpg';
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return '.png';
  if (/^GIF8[79]a/.test(buffer.toString('latin1', 0, 6))) return '.gif';
  if (buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP') return '.webp';
  return null;
}

// Stores a multer file and returns the URL to save; null when there is no file
async function saveUpload(file) {
  if (!file) return null;
  const ext = imageExtension(file.buffer);
  if (!ext) throw Object.assign(new Error('Only JPG, PNG, GIF or WEBP images are allowed'), { status: 400 });
  const name = crypto.randomUUID() + ext;

  if (process.env.S3_BUCKET) {
    const { PutObjectCommand } = require('@aws-sdk/client-s3');
    await s3().send(new PutObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: name,
      Body: file.buffer,
      ContentType: CONTENT_TYPES[ext],
      CacheControl: 'public, max-age=604800',
    }));
    return `${publicBase()}/${name}`;
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return `/uploads/${name}`;
}

// Removes a stored image. A failure only leaves an unused file behind, so it is just logged.
async function removeUpload(url) {
  if (!url) return;
  try {
    if (url.startsWith('/uploads/')) {
      await fs.rm(path.join(UPLOAD_DIR, path.basename(url)), { force: true });
    } else if (process.env.S3_BUCKET && url.startsWith(`${publicBase()}/`)) {
      const { DeleteObjectCommand } = require('@aws-sdk/client-s3');
      await s3().send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: path.basename(url) }));
    }
  } catch (err) {
    console.error('Could not remove upload', err);
  }
}

module.exports = { saveUpload, removeUpload, imageExtension, UPLOAD_DIR };
