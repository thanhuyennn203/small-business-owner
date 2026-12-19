import { Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { ROUTES } from '../constants/routes';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { CategoriesPage } from '../features/categories/pages/CategoriesPage';
import { NavigationPlaceholderPage } from '../features/navigation/pages/NavigationPlaceholderPage';
import { NotFoundPage } from '../features/not-found/pages/NotFoundPage';
import { useAuth } from '../hooks/useAuth';

export function AppRoutes() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route path="/" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
      <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
      <Route
        path={ROUTES.LOGIN}
        element={isAuthenticated ? <Navigate to={ROUTES.DASHBOARD} replace /> : <LoginPage />}
      />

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
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
