import { useCallback, useMemo, useState } from 'react';
import { AuthContext } from '../hooks/useAuth';
import {
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  saveAuthSession,
  updateStoredUser,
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

  const updateUser = useCallback((nextUser) => {
    setUser((prevUser) => {
      const merged = nextUser ? { ...(prevUser || {}), ...nextUser } : null;
      updateStoredUser(merged);
      return merged;
    });
  }, []);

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
      updateUser,
      logout,
    }),
    [user, token, loginSession, updateUser, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
