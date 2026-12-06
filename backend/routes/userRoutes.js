const express = require('express');
const { signup, login } = require('../controllers/userController');
const { signupRules, loginRules } = require('../validators/userValidators');
const validate = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiters');
const { asyncHandler } = require('../utils/helpers');

const router = express.Router();

// Both auth endpoints are protected by the strict auth rate limiter (429 when exceeded).
router.post('/signup', authLimiter, signupRules, validate, asyncHandler(signup));
router.post('/login', authLimiter, loginRules, validate, asyncHandler(login));

module.exports = router;
