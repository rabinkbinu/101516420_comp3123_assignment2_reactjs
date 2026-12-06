const { body } = require('express-validator');

// Password rules (mirrored in frontend/src/utils/validation.js):
// 8-64 characters, at least one uppercase letter, one lowercase letter, one digit and one special character.
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,64}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,30}$/;

const signupRules = [
  body('username')
    .exists({ values: 'falsy' }).withMessage('Username is required.').bail()
    .isString().withMessage('Username must be text.').bail()
    .trim()
    .matches(USERNAME_REGEX).withMessage('Username must be 3-30 characters: letters, numbers or underscores.')
    .toLowerCase(),
  body('email')
    .exists({ values: 'falsy' }).withMessage('Email is required.').bail()
    .isString().withMessage('Email must be text.').bail()
    .trim()
    .isEmail().withMessage('Please enter a valid email address.').bail()
    .isLength({ max: 254 }).withMessage('Email is too long.')
    .toLowerCase(),
  body('password')
    .exists({ values: 'falsy' }).withMessage('Password is required.').bail()
    .isString().withMessage('Password must be text.').bail()
    .matches(PASSWORD_REGEX)
    .withMessage('Password must be 8-64 characters and include uppercase, lowercase, a number and a special character.'),
];

// Login accepts { username, password } OR { email, password }.
const loginRules = [
  body('username').optional({ values: 'falsy' }).isString().withMessage('Username must be text.').bail()
    .trim().isLength({ max: 254 }).withMessage('Username is too long.').toLowerCase(),
  body('email').optional({ values: 'falsy' }).isString().withMessage('Email must be text.').bail()
    .trim().isEmail().withMessage('Please enter a valid email address.').toLowerCase(),
  body().custom((value, { req }) => {
    if (!req.body || (!req.body.username && !req.body.email)) {
      throw new Error('Username or email is required.');
    }
    return true;
  }),
  body('password')
    .exists({ values: 'falsy' }).withMessage('Password is required.').bail()
    .isString().withMessage('Password must be text.').bail()
    .isLength({ max: 128 }).withMessage('Password is too long.'),
];

module.exports = { signupRules, loginRules, PASSWORD_REGEX };
