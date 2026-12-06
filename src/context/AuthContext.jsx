import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const AuthContext = createContext(null);
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/+$/, '');

// Keep access tokens in memory. The server's HttpOnly cookie restores the session.
let accessToken = null;
let sessionUserId = null;
let pendingRefresh;

async function request(path, { method = 'GET', body, token } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    credentials: 'include',
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    ...(body && { body: JSON.stringify(body) }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success) {
    const message = payload?.details?.map?.((item) => item.message).join(' ') || payload?.message;
    throw Object.assign(new Error(message || 'The FitKart API is unavailable.'), { status: response.status });
  }
  return payload.data;
}

function saveSession(session) {
  accessToken = session.accessToken;
  sessionUserId = session.user._id;
  return session.user;
}

// Serialize cookie changes across tabs when the browser supports Web Locks.
function withSessionLock(action) {
  return navigator.locks ? navigator.locks.request('fitkart-auth-session', action) : action();
}

function refreshSession() {
  pendingRefresh ??= withSessionLock(async () =>
    saveSession(await request('/auth/refresh', { method: 'POST' }))
  ).finally(() => { pendingRefresh = null; });
  return pendingRefresh;
}

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    refreshSession()
      .then((profile) => { if (active) setUser(profile); })
      .catch((err) => {
        if (active && ![401, 403].includes(err.status)) {
          setError('Could not check your saved session. You can still try signing in.');
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function authenticate(signup, credentials) {
    const profile = await withSessionLock(async () =>
      saveSession(await request(signup ? '/auth/register' : '/auth/login', {
        method: 'POST', body: credentials,
      }))
    );
    setUser(profile);
    setError('');
  }

  async function logout() {
    await withSessionLock(async () => {
      await request('/auth/logout', { method: 'POST' });
      accessToken = null;
      sessionUserId = null;
    });
    setUser(null);
  }

  const userId = user?._id;
  const authenticatedGet = useCallback(async (path) => {
    if (!accessToken || sessionUserId !== userId) throw new Error('Sign in again to continue.');
    const token = accessToken;
    try {
      return await request(path, { token });
    } catch (err) {
      if (err.status !== 401 || !accessToken) throw err;
      if (accessToken === token) {
        try {
          setUser(await refreshSession());
        } catch (refreshError) {
          if ([401, 403].includes(refreshError.status)) {
            accessToken = null;
            sessionUserId = null;
            setUser(null);
          }
          throw refreshError;
        }
      }
      if (sessionUserId !== userId) throw new Error('The signed-in account has changed.');
      return request(path, { token: accessToken });
    }
  }, [userId]);

  return <AuthContext.Provider value={{ user, loading, error, authenticate, logout, authenticatedGet }}>
    {children}
  </AuthContext.Provider>;
}
