import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, onUnauthorized } from '../api/client.js';

// Session boundary: asks the server who the staff member is, exposes login/logout,
// and drops back to the login screen whenever any request returns 401.
const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', user: null, expired: false });

  const check = useCallback(async () => {
    try {
      const { user } = await api.session();
      setState({ status: 'in', user, expired: false });
    } catch {
      setState({ status: 'out', user: null, expired: false });
    }
  }, []);

  useEffect(() => { check(); }, [check]);

  useEffect(() => onUnauthorized(() => setState((s) => (s.status === 'in' ? { status: 'out', user: null, expired: true } : s))), []);

  const login = async (email, password) => {
    const { user } = await api.login(email, password);
    setState({ status: 'in', user, expired: false });
  };
  const logout = async () => {
    try { await api.logout(); } catch { /* session is dropped either way */ }
    setState({ status: 'out', user: null, expired: false });
  };

  return <AuthCtx.Provider value={{ ...state, login, logout }}>{children}</AuthCtx.Provider>;
}
