import api from './client';

export async function signupRequest({ username, email, password }) {
  const { data } = await api.post('/user/signup', { username, email, password });
  return data;
}

/** Login accepts a username OR an email in the same input. */
export async function loginRequest({ identifier, password }) {
  const value = identifier.trim();
  const body = value.includes('@') ? { email: value, password } : { username: value, password };
  const { data } = await api.post('/user/login', body);
  return data; // { token, user, expires_at, ... }
}
