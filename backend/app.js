/**
 * Express application (no network listening here, so tests can import it).
 */
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config/env');
const logger = require('./utils/logger');
const { isDbConnected } = require('./config/db');
const requestLogger = require('./middleware/requestLogger');
const { apiLimiter } = require('./middleware/rateLimiters');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const userRoutes = require('./routes/userRoutes');
const employeeRoutes = require('./routes/employeeRoutes');

const app = express();

app.disable('x-powered-by');
// Needed behind a reverse proxy / cloud load balancer so rate limiting sees the real client IP.
app.set('trust proxy', config.trustProxy);

// --- Security headers (Helmet). This is a JSON API, so the CSP is locked down. ---
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'none'"],
      imgSrc: ["'self'"],
      frameAncestors: ["'none'"],
    },
  },
  // Default for API responses; relaxed below for /uploads only.
  crossOriginResourcePolicy: { policy: 'same-origin' },
}));

// --- CORS: only the configured frontend origin(s) may call the API from a browser. ---
const corsOptions = {
  origin(origin, callback) {
    // Requests without an Origin header (Postman, curl, health checks) are not browser CORS requests.
    if (!origin) return callback(null, true);
    if (config.corsOrigins.includes(origin)) return callback(null, true);
    logger.warn('CORS blocked request from disallowed origin', { origin });
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['RateLimit', 'RateLimit-Policy', 'Retry-After'],
  credentials: false,
  maxAge: 600,
  optionsSuccessStatus: 204,
};
app.use(cors(corsOptions));

app.use(requestLogger);
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));

// --- Health check (used by the Docker HEALTHCHECK) ---
app.get('/health', (req, res) => {
  const dbUp = isDbConnected();
  res.status(dbUp ? 200 : 503).json({
    status: dbUp ? 'ok' : 'degraded',
    service: 'comp3123-assignment2-backend',
    database: dbUp ? 'connected' : 'disconnected',
    uptime_seconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// --- Uploaded profile pictures ---
// The frontend runs on a different origin, so these images need a
// cross-origin resource policy, otherwise Helmet's default would block them in the browser.
app.use(
  '/uploads',
  (req, res, next) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'");
    next();
  },
  express.static(config.upload.dir, {
    dotfiles: 'deny',
    index: false,
    redirect: false,
    fallthrough: true,
    maxAge: '7d',
    setHeaders(res) {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  }),
);

// --- API routes ---
app.use('/api', apiLimiter);
app.use('/api/v1/user', userRoutes);
app.use('/api/v1/emp', employeeRoutes);

app.get('/', (req, res) => {
  res.json({ status: true, message: 'COMP 3123 Assignment 2 API. See /health and /api/v1.' });
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;
