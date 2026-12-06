const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { matchedData } = require('express-validator');
const User = require('../models/User');
const config = require('../config/env');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');
const { toPublicUser } = require('../utils/helpers');

// Compared against when the user does not exist, so the response time is similar
// either way (prevents discovering valid usernames by timing).
const DUMMY_HASH = bcrypt.hashSync('timing-safe-placeholder', config.bcryptRounds);

const signToken = (user) => jwt.sign(
  { sub: user._id.toString(), username: user.username },
  config.jwtSecret,
  { expiresIn: config.jwtExpiresIn, algorithm: 'HS256' },
);

// POST /api/v1/user/signup  -> 201
async function signup(req, res) {
  const { username, email, password } = matchedData(req, { locations: ['body'] });

  const existing = await User.findOne({ $or: [{ username }, { email }] }).lean();
  if (existing) {
    const field = existing.username === username ? 'username' : 'email';
    logger.warn('Signup rejected: duplicate', { field });
    throw new AppError(409, `A user with this ${field} already exists.`, {
      code: 'USER_EXISTS',
      errors: [{ field, message: `This ${field} is already registered.` }],
    });
  }

  const user = await User.create({ username, email, password });
  logger.info('User signed up', { userId: user._id.toString(), username: user.username });

  res.status(201).json({
    status: true,
    message: 'User created successfully.',
    user_id: user._id.toString(),
    user: toPublicUser(user),
  });
}

// POST /api/v1/user/login  -> 200
async function login(req, res) {
  const { username, email, password } = matchedData(req, { locations: ['body'] });
  const identifier = email || username;
  // "username" may contain an email if the client sent it in that field.
  const filter = email || (username && username.includes('@'))
    ? { email: identifier }
    : { username: identifier };

  const user = await User.findOne(filter).select('+password');
  const passwordOk = user
    ? await user.comparePassword(password)
    : await bcrypt.compare(password, DUMMY_HASH).then(() => false);

  if (!user || !passwordOk) {
    logger.warn('Login failed', { identifier, ip: req.ip });
    throw new AppError(401, 'Invalid username/email or password.', { code: 'INVALID_CREDENTIALS' });
  }

  const token = signToken(user);
  const decoded = jwt.decode(token);
  logger.info('Login succeeded', { userId: user._id.toString(), username: user.username });

  res.status(200).json({
    status: true,
    message: 'Login successful.',
    token,
    token_type: 'Bearer',
    expires_at: new Date(decoded.exp * 1000).toISOString(),
    user: toPublicUser(user),
  });
}

module.exports = { signup, login };
