import { Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { ROUTES } from '../constants/routes';
import { CategoriesPage } from '../features/categories/pages/CategoriesPage';
import { StockHistoryPage } from '../features/stock-history/pages/StockHistoryPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path={ROUTES.CATEGORIES} element={<CategoriesPage />} />
        <Route path={ROUTES.HISTORY} element={<StockHistoryPage />} />
      </Route>
      <Route path="*" element={<Navigate to={ROUTES.CATEGORIES} replace />} />
    </Routes>
  );
}
