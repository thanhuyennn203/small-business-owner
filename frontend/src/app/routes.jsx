import { Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { ROUTES } from '../constants/routes';
import { NavigationPlaceholderPage } from '../features/navigation/pages/NavigationPlaceholderPage';
import { NotFoundPage } from '../features/not-found/pages/NotFoundPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
      <Route path={ROUTES.LOGIN} element ={<Navigate to = {ROUTES.LOGIN} />} />
      <Route path={ROUTES.REGISTER} element ={<Navigate to = {ROUTES.REGISTER} />} />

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
        <Route path={ROUTES.CATEGORIES} element={<NavigationPlaceholderPage title="Categories" description="Manage your product categories." />} />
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
