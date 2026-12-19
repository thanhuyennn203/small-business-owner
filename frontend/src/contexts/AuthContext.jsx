import { useCallback, useMemo, useState } from 'react';
import { AuthContext } from '../hooks/useAuth';
import {
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  saveAuthSession,
} from '../utils/authStorage';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => (getStoredToken() ? getStoredUser() : null));

  const loginSession = useCallback(
    ({ token: nextToken, user: nextUser = null, remember = true }) => {
      saveAuthSession({ token: nextToken, user: nextUser, remember });
      setToken(nextToken || null);
      setUser(nextToken ? nextUser : null);
    },
    []
  );

  const logout = useCallback(() => {
    clearAuthSession();
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token),
      loginSession,
      logout,
    }),
    [user, token, loginSession, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
