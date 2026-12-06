/**
 * Turns Axios errors into short, user-friendly messages.
 * Raw error objects and stack traces are never shown in the UI.
 */

export function getRetryAfterSeconds(error) {
  const fromBody = error?.response?.data?.retry_after_seconds;
  if (Number.isFinite(fromBody)) return fromBody;
  const header = Number(error?.response?.headers?.['retry-after']);
  return Number.isFinite(header) ? header : null;
}

export function formatWait(seconds) {
  if (!seconds || seconds <= 0) return 'a moment';
  if (seconds < 60) return `${seconds} second${seconds === 1 ? '' : 's'}`;
  const minutes = Math.ceil(seconds / 60);
  return `${minutes} minute${minutes === 1 ? '' : 's'}`;
}

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  if (error.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
  if (!error.response) {
    return 'Cannot reach the server. Check your internet connection or try again in a moment.';
  }

  const { status, data } = error.response;
  const serverMessage = typeof data?.message === 'string' ? data.message : null;

  switch (status) {
    case 400:
      return serverMessage || 'Some of the information you entered is invalid.';
    case 401:
      return serverMessage || 'Invalid credentials. Please try again.';
    case 403:
      return 'You do not have permission to access this employee.';
    case 404:
      return serverMessage || 'The requested item was not found.';
    case 409:
      return serverMessage || 'This record already exists.';
    case 413:
      return 'The file is too large.';
    case 429:
      return `Too many requests. Please wait ${formatWait(getRetryAfterSeconds(error))} and try again.`;
    default:
      if (status >= 500) return 'The server ran into a problem. Please try again later.';
      return serverMessage || fallback;
  }
}

/** Maps backend validation errors [{ field, message }] to { field: message }. */
export function getFieldErrors(error) {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return list.reduce((acc, item) => {
    if (item?.field && !acc[item.field]) acc[item.field] = item.message;
    return acc;
  }, {});
}
