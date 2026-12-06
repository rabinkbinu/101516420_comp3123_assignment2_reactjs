/**
 * Application logger (winston).
 * - Writes JSON lines to logs/app.log (everything) and logs/error.log (errors only).
 * - Also prints to the console so `docker compose logs backend` shows activity.
 * - Sensitive keys (passwords, tokens, secrets, Authorization headers) are
 *   redacted before anything is written.
 */
const fs = require('fs');
const path = require('path');
const winston = require('winston');
const config = require('../config/env');

const SENSITIVE_KEYS = /pass(word)?|token|secret|authorization|cookie|jwt/i;

function redact(value, depth = 0) {
  if (depth > 5 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  const out = {};
  Object.entries(value).forEach(([key, val]) => {
    out[key] = SENSITIVE_KEYS.test(key) ? '[REDACTED]' : redact(val, depth + 1);
  });
  return out;
}

const redactFormat = winston.format((info) => {
  const { level, message, timestamp, ...meta } = info;
  return Object.assign(info, redact(meta));
});

try {
  fs.mkdirSync(config.logDir, { recursive: true });
} catch {
  // If the folder cannot be created we still log to the console.
}

const fileFormat = winston.format.combine(
  redactFormat(),
  winston.format.timestamp(),
  winston.format.json(),
);

const transports = [
  new winston.transports.File({
    filename: path.join(config.logDir, 'app.log'),
    maxsize: 5 * 1024 * 1024,
    maxFiles: 5,
    format: fileFormat,
  }),
  new winston.transports.File({
    filename: path.join(config.logDir, 'error.log'),
    level: 'error',
    maxsize: 5 * 1024 * 1024,
    maxFiles: 5,
    format: fileFormat,
  }),
];

if (config.nodeEnv !== 'test') {
  transports.push(
    new winston.transports.Console({
      format: winston.format.combine(
        redactFormat(),
        winston.format.timestamp(),
        winston.format.printf(({ timestamp, level, message, ...meta }) => {
          const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
          return `${timestamp} ${level.toUpperCase()} ${message}${extra}`;
        }),
      ),
    }),
  );
}

const logger = winston.createLogger({
  level: config.logLevel,
  transports,
  exitOnError: false,
});

// A logging failure (e.g. read-only folder) must never crash the API.
transports.forEach((t) => t.on('error', (err) => {
  // eslint-disable-next-line no-console
  console.error(`Logger transport error: ${err.message}`);
}));

logger.redact = redact;

module.exports = logger;
