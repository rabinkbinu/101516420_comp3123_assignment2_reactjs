/**
 * Rate limiting (express-rate-limit).
 * - authLimiter: strict limit on POST /api/v1/user/login and /signup (brute-force protection).
 * - apiLimiter: general limit for all /api routes.
 * Limits are configurable through environment variables (see .env.example).
 */
const rateLimit = require('express-rate-limit');
const config = require('../config/env');
const logger = require('../utils/logger');

const buildHandler = (message) => (req, res, next, options) => {
  const resetTime = req.rateLimit && req.rateLimit.resetTime;
  const retryAfterSeconds = resetTime
    ? Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 1000))
    : Math.ceil(options.windowMs / 1000);

  logger.warn('Rate limit exceeded', { ip: req.ip, method: req.method, path: req.originalUrl });

  res.status(options.statusCode).json({
    status: false,
    code: 'RATE_LIMITED',
    message,
    retry_after_seconds: retryAfterSeconds,
  });
};

const authLimiter = rateLimit({
  windowMs: config.rateLimit.authWindowMs,
  limit: config.rateLimit.authMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: buildHandler('Too many login or signup attempts. Please wait and try again later.'),
});

const apiLimiter = rateLimit({
  windowMs: config.rateLimit.apiWindowMs,
  limit: config.rateLimit.apiMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: buildHandler('Too many requests. Please slow down and try again shortly.'),
});

module.exports = { authLimiter, apiLimiter };
