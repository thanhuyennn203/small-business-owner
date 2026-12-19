import { API_ENDPOINTS } from '../constants/apiEndpoints';
import { DEFAULT_LIMIT, DEFAULT_PAGE } from '../constants/pagination';
import apiClient from './apiClient';
import { createMockTransaction, getMockIngredients, getMockTransactions } from './mock/stockMock';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const INGREDIENT_LOOKUP_LIMIT = 100;

/**
 * The only place that knows the API field names. When the real response shape
 * is confirmed, update these two mappers (and the request body below) only.
 */
export function mapTransaction(raw) {
  const before = Number(raw.quantity_before);
  const after = Number(raw.quantity_after);
  return {
    id: raw.id,
    ingredientId: raw.ingredient_id,
    ingredientName: raw.ingredient_name,
    unit: raw.unit,
    type: raw.type,
    quantity: Number(raw.quantity),
    quantityBefore: before,
    quantityAfter: after,
    difference: Math.round((after - before) * 100) / 100,
    reason: raw.reason,
    note: raw.note,
    userName: raw.user_name,
    createdAt: raw.created_at,
  };
}

export function mapIngredient(raw) {
  return {
    id: raw.id,
    name: raw.name,
    categoryName: raw.category_name,
    quantity: Number(raw.quantity),
    unit: raw.unit,
    minimumStock: Number(raw.minimum_stock),
  };
}

/** GET /api/stock-transactions → { data: Transaction[], meta } */
export async function getStockTransactions({
  page = DEFAULT_PAGE,
  limit = DEFAULT_LIMIT,
  type,
  ingredientId,
} = {}) {
  const params = { page, limit, type: type || undefined, ingredient_id: ingredientId || undefined };
  const payload = USE_MOCK
    ? await getMockTransactions(params)
    : await apiClient.get(API_ENDPOINTS.STOCK_TRANSACTIONS, { params });

  const items = Array.isArray(payload?.data) ? payload.data : [];
  return {
    data: items.map(mapTransaction),
    meta: payload?.meta ?? { page, limit, total: items.length, totalPages: 1 },
  };
}

/** Active ingredients for the ingredient selects (GET /api/ingredients). */
export async function getStockIngredients() {
  const params = { page: 1, limit: INGREDIENT_LOOKUP_LIMIT };
  const payload = USE_MOCK
    ? await getMockIngredients()
    : await apiClient.get(API_ENDPOINTS.INGREDIENTS, { params });

  const items = Array.isArray(payload?.data) ? payload.data : [];
  return items.map(mapIngredient);
}

/** POST /api/stock-transactions → Transaction */
export async function createStockTransaction({ ingredientId, type, quantity, reason, note }) {
  const body = {
    ingredient_id: ingredientId,
    type,
    quantity: Number(quantity),
    reason,
    note: note?.trim() || null,
  };
  const payload = USE_MOCK
    ? await createMockTransaction(body)
    : await apiClient.post(API_ENDPOINTS.STOCK_TRANSACTIONS, body);

  return mapTransaction(payload.data);
}
