/**
 * JWT authentication middleware.
 * Expects "Authorization: Bearer <jwt>". On success sets req.user = { id, username }.
 * The user id ALWAYS comes from the verified token, never from the request.
 */
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const config = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

async function authenticate(req, res, next) {
  try {
    const header = req.get('Authorization') || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      logger.warn('Auth rejected: missing or malformed Authorization header', { path: req.originalUrl, ip: req.ip });
      throw new AppError(401, 'Authentication required. Please log in.', { code: 'TOKEN_MISSING' });
    }

    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    } catch (err) {
      const expired = err.name === 'TokenExpiredError';
      logger.warn('Auth rejected: token verification failed', { reason: err.name, path: req.originalUrl, ip: req.ip });
      throw new AppError(
        401,
        expired ? 'Your session has expired. Please log in again.' : 'Invalid authentication token. Please log in again.',
        { code: expired ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID' },
      );
    }

    if (!payload.sub || !mongoose.isValidObjectId(payload.sub)) {
      throw new AppError(401, 'Invalid authentication token. Please log in again.', { code: 'TOKEN_INVALID' });
    }

    // The account must still exist (e.g. it may have been removed after the token was issued).
    const exists = await User.exists({ _id: payload.sub });
    if (!exists) {
      logger.warn('Auth rejected: user in token no longer exists', { userId: payload.sub });
      throw new AppError(401, 'Account not found. Please log in again.', { code: 'TOKEN_INVALID' });
    }

    req.user = { id: payload.sub, username: payload.username };
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = authenticate;
