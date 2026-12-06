const { body, param, query } = require('express-validator');

const NAME_REGEX = /^[\p{L}][\p{L} .'-]*$/u;
const TEXT_REGEX = /^[\p{L}\p{N}][\p{L}\p{N} .,&()/'+#-]*$/u;
const MAX_SALARY = 10000000;

const isValidJoinDate = (value) => {
  const date = new Date(value);
  const year = date.getUTCFullYear();
  const maxYear = new Date().getUTCFullYear() + 1;
  if (Number.isNaN(date.getTime()) || year < 1950 || year > maxYear) {
    throw new Error(`Date of joining must be a valid date between 1950 and ${maxYear}.`);
  }
  return true;
};

/**
 * Builds the employee field rules. For create every field is required;
 * for update every field is optional but still validated when present.
 */
function employeeFieldRules({ requireAll }) {
  const field = (name, label) => {
    const chain = body(name);
    return requireAll
      ? chain.exists({ values: 'falsy' }).withMessage(`${label} is required.`).bail()
      : chain.optional({ values: 'undefined' });
  };

  return [
    field('first_name', 'First name').isString().withMessage('First name must be text.').bail().trim()
      .isLength({ min: 1, max: 50 }).withMessage('First name must be 1-50 characters.').bail()
      .matches(NAME_REGEX).withMessage('First name may only contain letters, spaces, apostrophes, periods or hyphens.'),
    field('last_name', 'Last name').isString().withMessage('Last name must be text.').bail().trim()
      .isLength({ min: 1, max: 50 }).withMessage('Last name must be 1-50 characters.').bail()
      .matches(NAME_REGEX).withMessage('Last name may only contain letters, spaces, apostrophes, periods or hyphens.'),
    field('email', 'Email').isString().withMessage('Email must be text.').bail().trim()
      .isEmail().withMessage('Please enter a valid email address.').bail()
      .isLength({ max: 254 }).withMessage('Email is too long.')
      .toLowerCase(),
    field('position', 'Position').isString().withMessage('Position must be text.').bail().trim()
      .isLength({ min: 2, max: 100 }).withMessage('Position must be 2-100 characters.').bail()
      .matches(TEXT_REGEX).withMessage('Position contains invalid characters.'),
    field('department', 'Department').isString().withMessage('Department must be text.').bail().trim()
      .isLength({ min: 2, max: 100 }).withMessage('Department must be 2-100 characters.').bail()
      .matches(TEXT_REGEX).withMessage('Department contains invalid characters.'),
    field('salary', 'Salary')
      .isFloat({ gt: 0, max: MAX_SALARY }).withMessage(`Salary must be a positive number up to ${MAX_SALARY.toLocaleString('en-CA')}.`)
      .toFloat(),
    field('date_of_joining', 'Date of joining')
      .isISO8601({ strict: true }).withMessage('Date of joining must be a valid date (YYYY-MM-DD).').bail()
      .custom(isValidJoinDate)
      .toDate(),
  ];
}

const eidParam = param('eid').isMongoId().withMessage('Invalid employee id.');
const eidQuery = query('eid')
  .exists({ values: 'falsy' }).withMessage('Query parameter "eid" is required.').bail()
  .isMongoId().withMessage('Invalid employee id.');

const createEmployeeRules = employeeFieldRules({ requireAll: true });

const updateEmployeeRules = [
  ...employeeFieldRules({ requireAll: false }),
  body('remove_picture').optional().isIn(['true', 'false', true, false])
    .withMessage('remove_picture must be true or false.'),
];

const searchRules = [
  query('department').optional()
    .isString().withMessage('department must be a single text value.').bail()
    .trim().isLength({ max: 100 }).withMessage('department must be at most 100 characters.'),
  query('position').optional()
    .isString().withMessage('position must be a single text value.').bail()
    .trim().isLength({ max: 100 }).withMessage('position must be at most 100 characters.'),
  query().custom((value, { req }) => {
    const allowed = ['department', 'position'];
    const unknown = Object.keys(req.query).filter((k) => !allowed.includes(k));
    if (unknown.length) throw new Error(`Unknown search parameter(s): ${unknown.join(', ')}.`);
    const dep = typeof req.query.department === 'string' ? req.query.department.trim() : '';
    const pos = typeof req.query.position === 'string' ? req.query.position.trim() : '';
    if (!dep && !pos) throw new Error('Provide department and/or position to search.');
    return true;
  }),
];

module.exports = {
  createEmployeeRules,
  updateEmployeeRules,
  searchRules,
  eidParam,
  eidQuery,
};
