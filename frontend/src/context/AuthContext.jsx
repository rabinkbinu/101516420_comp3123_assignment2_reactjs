/**
 * Authentication state (Context API + localStorage).
 * - login(): stores the JWT and user, so the session survives a refresh.
 * - logout(): clears token, user and cached employee data, then replaces the
 *   history entry with /login (the back button cannot reopen protected pages).
 * - A 401 from any protected API call, or the token's expiry time passing,
 *   ends the session automatically.
 */
import {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { setUnauthorizedHandler } from '../api/client';
import {
  TOKEN_KEY, clearSession, getStoredUser, getToken, getTokenExpiry, isTokenExpired, saveSession,
} from '../utils/session';

const AuthContext = createContext(null);
const EXPIRED_MESSAGE = 'Your session has expired. Please log in again.';

function readInitialSession() {
  const token = getToken();
  if (!token || isTokenExpired(token)) {
    clearSession();
    return null;
  }
  return { token, user: getStoredUser() };
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [session, setSession] = useState(readInitialSession);

  const endSession = useCallback((notice) => {
    clearSession();
    setSession(null);
    navigate('/login', { replace: true, state: notice ? { notice } : undefined });
    // Drop cached employee data so the next user never sees it.
    setTimeout(() => queryClient.clear(), 0);
  }, [navigate, queryClient]);

  const login = useCallback((token, user) => {
    queryClient.clear();
    saveSession(token, user);
    setSession({ token, user });
  }, [queryClient]);

  const logout = useCallback(() => endSession('You have been logged out.'), [endSession]);

  // Any 401 on a protected request (missing / invalid / expired token).
  useEffect(() => {
    setUnauthorizedHandler((code) => {
      endSession(code === 'TOKEN_EXPIRED' ? EXPIRED_MESSAGE : 'Please log in again to continue.');
    });
    return () => setUnauthorizedHandler(null);
  }, [endSession]);

  // Log out exactly when the token expires, even if no request is made.
  useEffect(() => {
    if (!session) return undefined;
    const expiresAt = getTokenExpiry(session.token);
    if (!expiresAt) return undefined;
    const msLeft = expiresAt - Date.now();
    if (msLeft <= 0) {
      endSession(EXPIRED_MESSAGE);
      return undefined;
    }
    const id = setTimeout(() => endSession(EXPIRED_MESSAGE), Math.min(msLeft, 2147483647));
    return () => clearTimeout(id);
  }, [session, endSession]);

  // Logging out in one tab logs out the other tabs too.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === TOKEN_KEY && !event.newValue && session) endSession('You were logged out in another tab.');
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [session, endSession]);

  const value = useMemo(() => ({
    user: session?.user ?? null,
    isAuthenticated: Boolean(session),
    login,
    logout,
  }), [session, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
