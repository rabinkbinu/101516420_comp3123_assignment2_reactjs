/**
 * Runs after express-validator chains. Returns 400 with a list of
 * { field, message } objects so the frontend can show errors next to inputs.
 */
const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array({ onlyFirstError: true }).map((e) => ({
    field: e.path || 'request',
    message: e.msg,
  }));

  logger.warn('Validation failed', {
    method: req.method,
    path: req.baseUrl + req.path,
    fields: errors.map((e) => e.field),
    userId: req.user && req.user.id,
  });

  return next(new AppError(400, 'Validation failed. Please check the highlighted fields.', {
    code: 'VALIDATION_ERROR',
    errors,
  }));
}

module.exports = validate;
