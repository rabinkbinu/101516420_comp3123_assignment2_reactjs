/**
 * Local disk storage for profile pictures.
 *
 * Safety rules:
 * - The original file name is never used. Names are random UUIDs and the
 *   extension comes from the detected image type, not from the client.
 * - Files are only written after the content has been verified as a real
 *   JPEG/PNG/WebP image (magic bytes) and after ownership checks pass.
 * - Deletion only ever touches a plain file name inside the uploads folder,
 *   so a crafted value such as "../../server.js" cannot escape it.
 */
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const config = require('../config/env');
const logger = require('./logger');

const PUBLIC_PREFIX = '/uploads/';
const SAFE_NAME = /^[a-f0-9-]{36}\.(jpg|png|webp)$/;

const IMAGE_SIGNATURES = [
  { ext: 'jpg', mime: 'image/jpeg', test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    ext: 'png',
    mime: 'image/png',
    test: (b) => b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  {
    ext: 'webp',
    mime: 'image/webp',
    test: (b) => b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP',
  },
];

/** Returns { ext, mime } when the buffer really is an allowed image, else null. */
function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer)) return null;
  const match = IMAGE_SIGNATURES.find((sig) => sig.test(buffer));
  return match ? { ext: match.ext, mime: match.mime } : null;
}

async function ensureUploadDir() {
  await fs.mkdir(config.upload.dir, { recursive: true });
}

/** Saves a verified image buffer and returns its public path, e.g. /uploads/<uuid>.png */
async function saveImage(buffer, ext) {
  await ensureUploadDir();
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const target = path.join(config.upload.dir, fileName);
  // "wx" fails if the file somehow already exists, so nothing is overwritten.
  await fs.writeFile(target, buffer, { flag: 'wx', mode: 0o644 });
  return `${PUBLIC_PREFIX}${fileName}`;
}

/** Deletes a stored image given its public path. Never throws. */
async function deleteImage(publicPath) {
  if (!publicPath || typeof publicPath !== 'string' || !publicPath.startsWith(PUBLIC_PREFIX)) return;
  const fileName = path.basename(publicPath);
  if (!SAFE_NAME.test(fileName)) return;
  const target = path.join(config.upload.dir, fileName);
  if (path.dirname(target) !== config.upload.dir) return;
  try {
    await fs.unlink(target);
    logger.info('Profile picture deleted', { file: fileName });
  } catch (err) {
    if (err.code !== 'ENOENT') logger.warn('Could not delete profile picture', { file: fileName, reason: err.message });
  }
}

module.exports = { detectImageType, saveImage, deleteImage, ensureUploadDir, PUBLIC_PREFIX };
