import { App } from 'antd';
import { useEffect, useRef } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { ROUTES } from '../constants/routes';
import { ProtectedRoute } from '../features/auth/components/ProtectedRoute';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { CategoriesPage } from '../features/categories/pages/CategoriesPage';
import { NavigationPlaceholderPage } from '../features/navigation/pages/NavigationPlaceholderPage';
import { NotFoundPage } from '../features/not-found/pages/NotFoundPage';
import { useAuth } from '../hooks/useAuth';
import { setUnauthorizedHandler } from '../services/apiClient';
import { IS_AUTH_ENABLED } from '../utils/authConfig';

export function AppRoutes() {
  const { isAuthenticated, logout } = useAuth();
  const { message } = App.useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const isHandlingUnauthorizedRef = useRef(false);

  useEffect(() => {
    if (isAuthenticated) {
      isHandlingUnauthorizedRef.current = false;
    }
  }, [isAuthenticated]);

  useEffect(() => {
    const handleUnauthorized = () => {
      if (isHandlingUnauthorizedRef.current) {
        return;
      }
      isHandlingUnauthorizedRef.current = true;

      logout();
      message.warning('Your session has expired. Please log in again.');

      const from = `${location.pathname}${location.search}`;
      navigate(ROUTES.LOGIN, {
        replace: true,
        state: from && from !== ROUTES.LOGIN ? { from } : undefined,
      });
    };

    setUnauthorizedHandler(handleUnauthorized);
    return () => setUnauthorizedHandler(null);
  }, [location.pathname, location.search, logout, message, navigate]);

  const loginRedirectTarget =
    typeof location.state?.from === 'string' && location.state.from.startsWith('/')
      ? location.state.from
      : ROUTES.DASHBOARD;

  return (
    <Routes>
      <Route path="/" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
      <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
      <Route
        path={ROUTES.LOGIN}
        element={
          IS_AUTH_ENABLED && isAuthenticated ? (
            <Navigate to={loginRedirectTarget} replace />
          ) : (
            <LoginPage />
          )
        }
      />

      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route
            path={ROUTES.DASHBOARD}
            element={
              <NavigationPlaceholderPage
                title="Dashboard"
                description="A quick overview of your shop and inventory."
              />
            }
          />
          <Route
            path={ROUTES.INVENTORY}
            element={
              <NavigationPlaceholderPage
                title="Inventory"
                description="Inventory data will be connected when the ingredients API is ready."
              />
            }
          />
          <Route path={ROUTES.CATEGORIES} element={<CategoriesPage />} />
          <Route
            path={ROUTES.HISTORY}
            element={
              <NavigationPlaceholderPage
                title="Stock History"
                description="Review past stock changes and restock activity."
              />
            }
          />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
