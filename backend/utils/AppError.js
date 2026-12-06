/**
 * An error with an HTTP status code and an optional list of field errors.
 * Thrown from controllers/middleware and turned into JSON by errorHandler.
 */
class AppError extends Error {
  constructor(statusCode, message, { code, errors } = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.errors = errors;
  }
}

module.exports = AppError;
