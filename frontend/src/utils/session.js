/**
 * Session storage helpers.
 * The JWT is kept in localStorage so the session survives a page refresh.
 * Trade-off: any script running on the page (XSS) could read it. See README "Security".
 * The token is never written to the console.
 */
export const TOKEN_KEY = 'token';
const USER_KEY = 'user';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * Reads the "exp" claim (milliseconds) WITHOUT verifying the signature.
 * Only used to log the user out on time; the backend always verifies the token.
 */
export function getTokenExpiry(token) {
  try {
    const payload = token.split('.')[1];
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return typeof json.exp === 'number' ? json.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function isTokenExpired(token) {
  const exp = getTokenExpiry(token);
  return !exp || exp <= Date.now();
}
