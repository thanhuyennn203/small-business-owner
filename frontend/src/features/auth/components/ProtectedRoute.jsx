import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';
import { useAuth } from '../../../hooks/useAuth';
import { IS_AUTH_ENABLED } from '../../../utils/authConfig';

export function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!IS_AUTH_ENABLED || isAuthenticated) {
    return children ?? <Outlet />;
  }

  const from = `${location.pathname}${location.search}`;
  return <Navigate to={ROUTES.LOGIN} replace state={{ from }} />;
}
