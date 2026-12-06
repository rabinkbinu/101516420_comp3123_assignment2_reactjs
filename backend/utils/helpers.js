/**
 * Small shared helpers.
 */

// Wraps an async route handler so rejected promises reach the error handler.
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Escapes every RegExp metacharacter so user text is matched literally.
// Prevents regex injection and ReDoS through the search API.
const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Shape of a user object that is safe to return to clients (no password hash).
const toPublicUser = (user) => ({
  id: user._id.toString(),
  username: user.username,
  email: user.email,
  created_at: user.created_at,
});

module.exports = { asyncHandler, escapeRegex, toPublicUser };
