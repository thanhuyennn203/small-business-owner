/**
 * Dashboard API service (docs/api/features/dashboard.md).
 * VITE_USE_MOCK=true serves data from ./mock/dashboardMock.js with the exact API shape.
 */
import { API_ENDPOINTS } from '../constants/apiEndpoints';
import apiClient from './apiClient';
import { getMockDashboardSummary, getMockStockMovement } from './mock/dashboardMock';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

const DEFAULT_KPIS = {
  total_active: 0,
  category_count: 0,
  in_stock: 0,
  low_stock: 0,
  out_of_stock: 0,
  transactions_7d: 0,
  in_7d: 0,
  out_7d: 0,
};

function normalizeSummary(raw) {
  const kpis = raw?.kpis ?? {};
  const restock = raw?.restock ?? {};

  return {
    kpis: {
      total_active: Number(kpis.total_active ?? DEFAULT_KPIS.total_active),
      category_count: Number(kpis.category_count ?? DEFAULT_KPIS.category_count),
      in_stock: Number(kpis.in_stock ?? DEFAULT_KPIS.in_stock),
      low_stock: Number(kpis.low_stock ?? DEFAULT_KPIS.low_stock),
      out_of_stock: Number(kpis.out_of_stock ?? DEFAULT_KPIS.out_of_stock),
      transactions_7d: Number(kpis.transactions_7d ?? DEFAULT_KPIS.transactions_7d),
      in_7d: Number(kpis.in_7d ?? DEFAULT_KPIS.in_7d),
      out_7d: Number(kpis.out_7d ?? DEFAULT_KPIS.out_7d),
    },
    restock: {
      total: Number(restock.total ?? 0),
      items: Array.isArray(restock.items) ? restock.items : [],
    },
    recent_activities: Array.isArray(raw?.recent_activities) ? raw.recent_activities : [],
  };
}

function normalizeStockMovement(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((day) => ({
    date: day.date,
    in_count: Number(day.in_count ?? 0),
    out_count: Number(day.out_count ?? 0),
  }));
}

/** GET /api/dashboard/summary */
export async function getDashboardSummary() {
  const payload = USE_MOCK
    ? await getMockDashboardSummary()
    : await apiClient.get(API_ENDPOINTS.DASHBOARD_SUMMARY);

  return normalizeSummary(payload?.data);
}

/** GET /api/dashboard/stock-movement: 7 days, oldest first. Counts transactions, not quantities. */
export async function getStockMovement() {
  const payload = USE_MOCK
    ? await getMockStockMovement()
    : await apiClient.get(API_ENDPOINTS.DASHBOARD_STOCK_MOVEMENT);

  return normalizeStockMovement(payload?.data);
}
