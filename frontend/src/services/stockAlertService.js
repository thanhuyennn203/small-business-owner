/**
 * Stock alerts API (docs/api/features/stock-alerts.md).
 * VITE_USE_MOCK=true serves data from ./mock/stockAlertsMock.js with the same shape.
 */
import { API_ENDPOINTS } from '../constants/apiEndpoints';
import { DEFAULT_LIMIT, DEFAULT_PAGE } from '../constants/pagination';
import apiClient from './apiClient';
import { getMockStockAlerts } from './mock/stockAlertsMock';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

function mapStockAlert(raw) {
  return {
    ingredientId: raw.ingredient_id,
    ingredientCode: raw.ingredient_code,
    ingredientName: raw.ingredient_name,
    quantity: Number(raw.quantity),
    minimumStock: Number(raw.minimum_stock),
    unit: raw.unit,
  };
}

/** GET /api/stock-alerts → { total, items, page, totalPages }, out of stock first. */
export async function getStockAlerts({ page = DEFAULT_PAGE, limit = DEFAULT_LIMIT } = {}) {
  const params = { page, limit };
  const payload = USE_MOCK
    ? await getMockStockAlerts(params)
    : await apiClient.get(API_ENDPOINTS.STOCK_ALERTS, { params });

  const items = Array.isArray(payload?.data?.items) ? payload.data.items : [];
  return {
    total: Number(payload?.data?.total ?? 0),
    items: items.map(mapStockAlert),
    page,
    totalPages: Number(payload?.meta?.totalPages ?? 0),
  };
}
