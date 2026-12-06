/**
 * Centralized error handling. Every error leaves the API as JSON:
 *   { "status": false, "message": "...", "code": "...", "errors": [ ... ] }
 * Stack traces and internal details are logged, never sent to the client.
 */
const mongoose = require('mongoose');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

function notFound(req, res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.path}`, { code: 'ROUTE_NOT_FOUND' }));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let error = err;

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    error = new AppError(400, 'Malformed JSON in request body.', { code: 'MALFORMED_JSON' });
  } else if (err.type === 'entity.too.large') {
    error = new AppError(400, 'Request body is too large.', { code: 'BODY_TOO_LARGE' });
  } else if (err instanceof mongoose.Error.CastError) {
    error = new AppError(400, `Invalid value for ${err.path}.`, { code: 'INVALID_ID' });
  } else if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    error = new AppError(400, 'Validation failed.', { code: 'VALIDATION_ERROR', errors });
  } else if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {}).find((k) => k !== 'user') || 'field';
    error = new AppError(409, `A record with this ${field} already exists.`, {
      code: 'DUPLICATE',
      errors: [{ field, message: `This ${field} is already in use.` }],
    });
  }

  if (!(error instanceof AppError)) {
    logger.error('Unhandled error', {
      method: req.method,
      path: req.originalUrl,
      error: err.message,
      stack: err.stack,
    });
    return res.status(500).json({
      status: false,
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong on our side. Please try again later.',
    });
  }

  if (error.statusCode >= 500) {
    logger.error(error.message, { method: req.method, path: req.originalUrl, code: error.code });
  }

  const body = { status: false, message: error.message };
  if (error.code) body.code = error.code;
  if (error.errors) body.errors = error.errors;
  return res.status(error.statusCode).json(body);
}

module.exports = { notFound, errorHandler };
