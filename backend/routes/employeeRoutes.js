const express = require('express');
const authenticate = require('../middleware/auth');
const validate = require('../middleware/validate');
const { uploadProfilePicture, verifyImage } = require('../middleware/upload');
const {
  createEmployeeRules, updateEmployeeRules, searchRules, eidParam, eidQuery,
} = require('../validators/employeeValidators');
const ctrl = require('../controllers/employeeController');
const { asyncHandler } = require('../utils/helpers');

const router = express.Router();

// Every employee route requires a valid JWT.
router.use(authenticate);

router.get('/employees', asyncHandler(ctrl.listEmployees));

// Defined BEFORE /employees/:eid so "search" is not treated as an employee id.
router.get('/employees/search', searchRules, validate, asyncHandler(ctrl.searchEmployees));

router.post(
  '/employees',
  uploadProfilePicture, // parses multipart/form-data (JSON bodies pass straight through)
  verifyImage,
  createEmployeeRules,
  validate,
  asyncHandler(ctrl.createEmployee),
);

router.get('/employees/:eid', eidParam, validate, asyncHandler(ctrl.getEmployee));

router.put(
  '/employees/:eid',
  eidParam,
  validate,
  uploadProfilePicture,
  verifyImage,
  updateEmployeeRules,
  validate,
  asyncHandler(ctrl.updateEmployee),
);

// Assignment 1 form: DELETE /api/v1/emp/employees?eid=xxx
router.delete('/employees', eidQuery, validate, asyncHandler(ctrl.deleteEmployee));

module.exports = router;
