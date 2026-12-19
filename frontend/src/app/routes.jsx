import { Button, Space, Typography } from 'antd';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { ROUTES } from '../constants/routes';
import { AuthLayout } from '../features/auth/components/AuthLayout';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { CategoriesPage } from '../features/categories/pages/CategoriesPage';
import { NavigationPlaceholderPage } from '../features/navigation/pages/NavigationPlaceholderPage';
import { NotFoundPage } from '../features/not-found/pages/NotFoundPage';

// TODO(SBO-56): Replace temporary placeholder with LoginPage
function LoginPlaceholder() {
  const { state } = useLocation();

  return (
    <AuthLayout>
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Welcome back
        </Typography.Title>
        <Typography.Text type="secondary">
          {state?.registeredEmail
            ? `Account created for ${state.registeredEmail}. Login page will be implemented in SBO-56.`
            : 'Login page will be implemented in SBO-56.'}
        </Typography.Text>
        <Space>
          <Link to={ROUTES.REGISTER}>
            <Button type="primary">Back to Register</Button>
          </Link>
          <Link to={ROUTES.DASHBOARD}>
            <Button>Go to Dashboard</Button>
          </Link>
        </Space>
      </Space>
    </AuthLayout>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
      <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
      <Route path={ROUTES.LOGIN} element={<LoginPlaceholder />} />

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
