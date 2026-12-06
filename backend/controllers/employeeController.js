/**
 * Employee controllers.
 *
 * OWNERSHIP: every query includes `user: req.user.id`, which comes from the
 * verified JWT. A client can never choose which user's data it reads or writes.
 */
const { matchedData } = require('express-validator');
const Employee = require('../models/Employee');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');
const { escapeRegex } = require('../utils/helpers');
const { saveImage, deleteImage } = require('../utils/fileStorage');

const EMPLOYEE_FIELDS = ['first_name', 'last_name', 'email', 'position', 'department', 'salary', 'date_of_joining'];

const pickEmployeeFields = (data) => EMPLOYEE_FIELDS.reduce((acc, key) => {
  if (data[key] !== undefined) acc[key] = data[key];
  return acc;
}, {});

/**
 * Loads an employee and confirms it belongs to the caller.
 * - 404 if no employee has this id
 * - 403 if it exists but belongs to another user (logged as an authorization failure)
 */
async function findOwnedEmployee(eid, req) {
  const employee = await Employee.findById(eid);
  if (!employee) {
    throw new AppError(404, 'Employee not found.', { code: 'EMPLOYEE_NOT_FOUND' });
  }
  if (employee.user.toString() !== req.user.id) {
    logger.warn('Authorization failure: cross-user employee access blocked', {
      userId: req.user.id,
      employeeId: eid,
      method: req.method,
    });
    throw new AppError(403, 'You do not have permission to access this employee.', { code: 'FORBIDDEN' });
  }
  return employee;
}

// GET /api/v1/emp/employees  -> 200 (array)
async function listEmployees(req, res) {
  const employees = await Employee.find({ user: req.user.id }).sort({ created_at: -1 });
  res.status(200).json(employees);
}

// GET /api/v1/emp/employees/search?department=&position=  -> 200 (array, possibly empty)
async function searchEmployees(req, res) {
  const { department, position } = matchedData(req, { locations: ['query'] });
  const filter = { user: req.user.id }; // never leaks other users' employees
  if (department) filter.department = { $regex: escapeRegex(department), $options: 'i' };
  if (position) filter.position = { $regex: escapeRegex(position), $options: 'i' };

  const employees = await Employee.find(filter).sort({ created_at: -1 });
  logger.info('Employee search', { userId: req.user.id, department, position, results: employees.length });
  res.status(200).json(employees);
}

// GET /api/v1/emp/employees/:eid  -> 200
async function getEmployee(req, res) {
  const employee = await findOwnedEmployee(req.params.eid, req);
  res.status(200).json(employee);
}

// POST /api/v1/emp/employees  -> 201 (JSON or multipart/form-data with profile_picture)
async function createEmployee(req, res) {
  const data = pickEmployeeFields(matchedData(req, { locations: ['body'] }));

  const duplicate = await Employee.exists({ user: req.user.id, email: data.email });
  if (duplicate) {
    throw new AppError(409, 'You already have an employee with this email.', {
      code: 'DUPLICATE',
      errors: [{ field: 'email', message: 'This email is already used by one of your employees.' }],
    });
  }

  let picturePath = null;
  if (req.file) picturePath = await saveImage(req.file.buffer, req.file.detectedExt);

  try {
    const employee = await Employee.create({ ...data, profile_picture: picturePath, user: req.user.id });
    logger.info('Employee created', { userId: req.user.id, employeeId: employee._id.toString(), hasPicture: !!picturePath });
    res.status(201).json({
      status: true,
      message: 'Employee created successfully.',
      employee_id: employee._id.toString(),
      employee,
    });
  } catch (err) {
    await deleteImage(picturePath); // do not leave orphan files behind
    throw err;
  }
}

// PUT /api/v1/emp/employees/:eid  -> 200 (JSON or multipart/form-data with profile_picture)
async function updateEmployee(req, res) {
  // Ownership is checked BEFORE any file is written.
  const employee = await findOwnedEmployee(req.params.eid, req);
  const validated = matchedData(req, { locations: ['body'] });
  const updates = pickEmployeeFields(validated);
  const removePicture = String(validated.remove_picture) === 'true';

  if (!req.file && !removePicture && Object.keys(updates).length === 0) {
    throw new AppError(400, 'Provide at least one field to update.', { code: 'NO_UPDATES' });
  }

  if (updates.email && updates.email !== employee.email) {
    const duplicate = await Employee.exists({ user: req.user.id, email: updates.email, _id: { $ne: employee._id } });
    if (duplicate) {
      throw new AppError(409, 'You already have an employee with this email.', {
        code: 'DUPLICATE',
        errors: [{ field: 'email', message: 'This email is already used by one of your employees.' }],
      });
    }
  }

  const oldPicture = employee.profile_picture;
  let newPicture;
  if (req.file) newPicture = await saveImage(req.file.buffer, req.file.detectedExt);
  else if (removePicture) newPicture = null;

  try {
    // Defence in depth: the write itself is also scoped to the owner.
    const saved = await Employee.findOneAndUpdate(
      { _id: employee._id, user: req.user.id },
      { $set: { ...updates, ...(newPicture !== undefined ? { profile_picture: newPicture } : {}) } },
      { new: true, runValidators: true },
    );
    if (!saved) throw new AppError(404, 'Employee not found.', { code: 'EMPLOYEE_NOT_FOUND' });

    if (newPicture !== undefined && oldPicture && oldPicture !== newPicture) await deleteImage(oldPicture);
    logger.info('Employee updated', {
      userId: req.user.id,
      employeeId: saved._id.toString(),
      fields: Object.keys(updates),
      pictureChanged: newPicture !== undefined,
    });
    res.status(200).json({ status: true, message: 'Employee updated successfully.', employee: saved });
  } catch (err) {
    if (newPicture) await deleteImage(newPicture);
    throw err;
  }
}

// DELETE /api/v1/emp/employees?eid=xxx  -> 204
async function deleteEmployee(req, res) {
  const { eid } = req.query;
  const employee = await findOwnedEmployee(eid, req);
  await Employee.deleteOne({ _id: employee._id, user: req.user.id });
  await deleteImage(employee.profile_picture);
  logger.info('Employee deleted', { userId: req.user.id, employeeId: eid });
  res.status(204).send();
}

module.exports = {
  listEmployees,
  searchEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  deleteEmployee,
};
