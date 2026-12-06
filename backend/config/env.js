/**
 * Loads and validates environment variables in one place.
 * Secrets (MONGODB_URI, JWT_SECRET) are never hard-coded: the app refuses
 * to start if they are missing.
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const toInt = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const required = ['MONGODB_URI', 'JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
  // eslint-disable-next-line no-console
  console.error(`Missing required environment variables: ${missing.join(', ')}. See .env.example.`);
  process.exit(1);
}

if (process.env.JWT_SECRET.length < 32) {
  // eslint-disable-next-line no-console
  console.error('JWT_SECRET must be at least 32 characters long.');
  process.exit(1);
}

// CORS_ORIGIN can hold one origin or a comma-separated list. Wildcards are refused.
const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

if (corsOrigins.includes('*')) {
  // eslint-disable-next-line no-console
  console.error('CORS_ORIGIN must list explicit origins; "*" is not allowed.');
  process.exit(1);
}

const trustProxyRaw = process.env.TRUST_PROXY;
let trustProxy = false;
if (trustProxyRaw && trustProxyRaw !== 'false') {
  trustProxy = /^\d+$/.test(trustProxyRaw) ? Number(trustProxyRaw) : trustProxyRaw === 'true';
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: toInt(process.env.PORT, 5000),
  mongodbUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  bcryptRounds: toInt(process.env.BCRYPT_SALT_ROUNDS, 12),
  corsOrigins,
  trustProxy,
  rateLimit: {
    authWindowMs: toInt(process.env.AUTH_RATE_LIMIT_WINDOW_MINUTES, 15) * 60 * 1000,
    authMax: toInt(process.env.AUTH_RATE_LIMIT_MAX, 10),
    apiWindowMs: toInt(process.env.API_RATE_LIMIT_WINDOW_MINUTES, 15) * 60 * 1000,
    apiMax: toInt(process.env.API_RATE_LIMIT_MAX, 300),
  },
  upload: {
    dir: path.resolve(__dirname, '..', process.env.UPLOAD_DIR || 'uploads'),
    maxFileSizeBytes: toInt(process.env.MAX_UPLOAD_SIZE_MB, 2) * 1024 * 1024,
  },
  logDir: path.resolve(__dirname, '..', process.env.LOG_DIR || 'logs'),
  logLevel: process.env.LOG_LEVEL || 'info',
};
