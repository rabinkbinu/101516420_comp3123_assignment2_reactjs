/**
 * Client-side validation. These rules mirror the backend validators
 * (backend/validators/*.js) to give instant feedback. The backend remains
 * the source of truth and re-validates everything.
 */

export const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,30}$/;
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,64}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_REGEX = /^[\p{L}][\p{L} .'-]*$/u;
const TEXT_REGEX = /^[\p{L}\p{N}][\p{L}\p{N} .,&()/'+#-]*$/u;

export const PASSWORD_HINT = '8-64 characters with uppercase, lowercase, a number and a special character.';

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export function validateLogin({ identifier, password }) {
  const errors = {};
  const id = identifier.trim();
  if (!id) errors.identifier = 'Username or email is required.';
  else if (id.includes('@') && !EMAIL_REGEX.test(id)) errors.identifier = 'Please enter a valid email address.';
  if (!password) errors.password = 'Password is required.';
  return errors;
}

export function validateSignup({ username, email, password, confirmPassword }) {
  const errors = {};
  if (!username.trim()) errors.username = 'Username is required.';
  else if (!USERNAME_REGEX.test(username.trim())) {
    errors.username = 'Username must be 3-30 characters: letters, numbers or underscores.';
  }
  if (!email.trim()) errors.email = 'Email is required.';
  else if (!EMAIL_REGEX.test(email.trim())) errors.email = 'Please enter a valid email address.';
  if (!password) errors.password = 'Password is required.';
  else if (!PASSWORD_REGEX.test(password)) errors.password = `Password must be ${PASSWORD_HINT}`;
  if (!confirmPassword) errors.confirmPassword = 'Please confirm your password.';
  else if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match.';
  return errors;
}

export function validateEmployee(values) {
  const errors = {};
  const v = Object.fromEntries(Object.entries(values).map(([k, val]) => [k, typeof val === 'string' ? val.trim() : val]));

  if (!v.first_name) errors.first_name = 'First name is required.';
  else if (v.first_name.length > 50 || !NAME_REGEX.test(v.first_name)) {
    errors.first_name = 'Use up to 50 letters, spaces, apostrophes, periods or hyphens.';
  }
  if (!v.last_name) errors.last_name = 'Last name is required.';
  else if (v.last_name.length > 50 || !NAME_REGEX.test(v.last_name)) {
    errors.last_name = 'Use up to 50 letters, spaces, apostrophes, periods or hyphens.';
  }
  if (!v.email) errors.email = 'Email is required.';
  else if (!EMAIL_REGEX.test(v.email)) errors.email = 'Please enter a valid email address.';

  if (!v.position) errors.position = 'Position is required.';
  else if (v.position.length < 2 || v.position.length > 100 || !TEXT_REGEX.test(v.position)) {
    errors.position = 'Position must be 2-100 characters (letters, numbers and basic punctuation).';
  }
  if (!v.department) errors.department = 'Department is required.';
  else if (v.department.length < 2 || v.department.length > 100 || !TEXT_REGEX.test(v.department)) {
    errors.department = 'Department must be 2-100 characters (letters, numbers and basic punctuation).';
  }

  const salary = Number(v.salary);
  if (v.salary === '' || v.salary === null || v.salary === undefined) errors.salary = 'Salary is required.';
  else if (!Number.isFinite(salary) || salary <= 0) errors.salary = 'Salary must be a positive number.';
  else if (salary > 10000000) errors.salary = 'Salary must be 10,000,000 or less.';

  if (!v.date_of_joining) errors.date_of_joining = 'Date of joining is required.';
  else {
    const date = new Date(`${v.date_of_joining}T00:00:00Z`);
    const maxYear = new Date().getUTCFullYear() + 1;
    if (Number.isNaN(date.getTime()) || date.getUTCFullYear() < 1950 || date.getUTCFullYear() > maxYear) {
      errors.date_of_joining = `Enter a valid date between 1950 and ${maxYear}.`;
    }
  }
  return errors;
}

/** Returns an error message for an invalid image file, or '' when it is acceptable. */
export function validateImageFile(file) {
  if (!file) return '';
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return 'Only JPEG, PNG or WebP images are allowed.';
  if (file.size > MAX_IMAGE_BYTES) {
    return `Image is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum size is 2 MB.`;
  }
  return '';
}
