/**
 * Shared Axios instance.
 * - baseURL comes from VITE_API_BASE_URL (build-time env variable, visible to the browser,
 *   so it must never contain secrets).
 * - Request interceptor adds "Authorization: Bearer <jwt>".
 * - Response interceptor reports 401s so the app can clear the session and go to /login.
 */
import axios from 'axios';
import { getToken } from '../utils/session';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1').replace(/\/+$/, '');
export const API_ORIGIN = new URL(API_BASE_URL, window.location.origin).origin;

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: { Accept: 'application/json' },
});

let unauthorizedHandler = null;

/** Registered by AuthContext: called when a protected request returns 401. */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    // eslint-disable-next-line no-param-reassign
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    // A 401 from login means "wrong password", not "session expired".
    const isAuthEndpoint = /\/user\/(login|signup)$/.test(url);
    if (status === 401 && !isAuthEndpoint && unauthorizedHandler) {
      unauthorizedHandler(error.response?.data?.code);
    }
    return Promise.reject(error);
  },
);

export default api;
