/**
 * Profile picture upload handling (multer).
 *
 * Files are kept in memory first (max 2 MB by default) so that:
 *   1. the declared MIME type is checked (fileFilter),
 *   2. the real content is checked with magic bytes (verifyImage),
 *   3. ownership is checked in the controller,
 * and only THEN the file is written to disk with a random name.
 * Nothing is written for rejected or unauthorized requests.
 */
const multer = require('multer');
const config = require('../config/env');
const AppError = require('../utils/AppError');
const { detectImageType } = require('../utils/fileStorage');
const logger = require('../utils/logger');

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const FIELD_NAME = 'profile_picture';
const maxMb = Math.round((config.upload.maxFileSizeBytes / (1024 * 1024)) * 10) / 10;

const multerInstance = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.upload.maxFileSizeBytes,
    files: 1,
    fields: 20,
    fieldSize: 10 * 1024,
    parts: 25,
  },
  fileFilter(req, file, cb) {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return cb(new AppError(400, 'Invalid file type. Only JPEG, PNG and WebP images are allowed.', {
        code: 'INVALID_FILE_TYPE',
        errors: [{ field: FIELD_NAME, message: 'Only JPEG, PNG and WebP images are allowed.' }],
      }));
    }
    return cb(null, true);
  },
});

// Translates multer's own errors into consistent JSON errors.
function uploadProfilePicture(req, res, next) {
  multerInstance.single(FIELD_NAME)(req, res, (err) => {
    if (!err) return next();
    if (err instanceof AppError) {
      logger.warn('Upload rejected', { reason: err.code, userId: req.user && req.user.id });
      return next(err);
    }
    if (err instanceof multer.MulterError) {
      logger.warn('Upload rejected', { reason: err.code, userId: req.user && req.user.id });
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new AppError(400, `File too large. The maximum size is ${maxMb} MB.`, {
          code: 'FILE_TOO_LARGE',
          errors: [{ field: FIELD_NAME, message: `Image must be ${maxMb} MB or smaller.` }],
        }));
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(new AppError(400, `Unexpected file field. Upload the image in the "${FIELD_NAME}" field.`, {
          code: 'UNEXPECTED_FILE',
        }));
      }
      return next(new AppError(400, 'Invalid upload request.', { code: err.code }));
    }
    return next(err);
  });
}

// Confirms the uploaded bytes are really a JPEG/PNG/WebP image (not a renamed script or executable).
function verifyImage(req, res, next) {
  if (!req.file) return next();
  const detected = detectImageType(req.file.buffer);
  if (!detected) {
    logger.warn('Upload rejected: content is not a valid image', { userId: req.user && req.user.id });
    return next(new AppError(400, 'Invalid file type. The file content is not a valid JPEG, PNG or WebP image.', {
      code: 'INVALID_FILE_TYPE',
      errors: [{ field: FIELD_NAME, message: 'File content is not a valid JPEG, PNG or WebP image.' }],
    }));
  }
  req.file.detectedExt = detected.ext;
  return next();
}

module.exports = { uploadProfilePicture, verifyImage, ALLOWED_MIME_TYPES };
