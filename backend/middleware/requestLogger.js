/**
 * Logs every request once it finishes: timestamp, method, path, status, duration, IP and user id.
 * Request bodies, headers and tokens are deliberately NOT logged.
 */
const logger = require('../utils/logger');

function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    const entry = {
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      duration_ms: Math.round(durationMs * 10) / 10,
      ip: req.ip,
    };
    if (req.user) entry.userId = req.user.id;

    if (res.statusCode >= 500) logger.error('HTTP request', entry);
    else if (res.statusCode >= 400) logger.warn('HTTP request', entry);
    else logger.info('HTTP request', entry);
  });
  next();
}

module.exports = requestLogger;
