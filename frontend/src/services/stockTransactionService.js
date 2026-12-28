/**
 * Stock API (docs/api/features/stock-transactions.md).
 * VITE_USE_MOCK=true serves everything from ./mock/stockMock.js with the same shapes.
 */
import { API_ENDPOINTS } from '../constants/apiEndpoints';
import { DEFAULT_LIMIT, DEFAULT_PAGE } from '../constants/pagination';
import { TRANSACTION_TYPES } from '../constants/stockTransaction';
import apiClient from './apiClient';
import { notifyInventoryChanged } from './inventoryEvents';
import {
  createMockStockCounts,
  createMockStockTransactions,
  getMockIngredientById,
  getMockIngredients,
  getMockTransactions,
} from './mock/stockMock';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const INGREDIENT_LOOKUP_LIMIT = 100;

/** API result item / history row → UI object. */
export function mapTransaction(raw) {
  const before = Number(raw.quantity_before);
  const after = Number(raw.quantity_after);
  return {
    id: raw.transaction_id ?? raw.id,
    ingredientId: raw.ingredient_id,
    ingredientCode: raw.ingredient_code,
    ingredientName: raw.ingredient_name,
    unit: raw.unit,
    type: raw.type,
    quantity: Number(raw.quantity),
    quantityBefore: before,
    quantityAfter: after,
    difference: raw.difference ?? Math.round((after - before) * 100) / 100,
    reason: raw.reason,
    note: raw.note,
    image: raw.image ?? null,
    status: raw.status,
    userName: raw.user_name,
    createdAt: raw.created_at,
  };
}

export function mapIngredient(raw) {
  return {
    id: raw.id,
    code: raw.code,
    name: raw.name,
    categoryName: raw.category_name,
    quantity: Number(raw.quantity),
    unit: raw.unit,
    minimumStock: Number(raw.minimum_stock),
    status: raw.status,
    isDeleted: Boolean(raw.is_deleted),
  };
}

/**
 * GET /api/stock-transactions
 * query: { page, limit, ingredientId, type, reason, from, to, sort, order }
 */
export async function getStockTransactions({
  page = DEFAULT_PAGE,
  limit = DEFAULT_LIMIT,
  ingredientId,
  type,
  reason,
  from,
  to,
  sort,
  order,
} = {}) {
  const params = Object.fromEntries(
    Object.entries({
      page,
      limit,
      ingredient_id: ingredientId,
      type,
      reason,
      from,
      to,
      sort,
      order,
    }).filter(([, value]) => value !== undefined && value !== null && value !== '')
  );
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

/** Single ingredient lookup (GET /api/ingredients/:id), works for soft-deleted items too. */
export async function getStockIngredientById(id) {
  const payload = USE_MOCK
    ? await getMockIngredientById(id)
    : await apiClient.get(`${API_ENDPOINTS.INGREDIENTS}/${id}`);

  return payload?.data ? mapIngredient(payload.data) : null;
}

/**
 * Saves many items of one type in one request (all or nothing).
 * IN/OUT  → POST /api/stock-transactions { type, items: [{ ingredient_id, quantity, reason, note }] }
 * COUNT   → POST /api/stock-counts       { items: [{ ingredient_id, counted_quantity, reason, note }] }
 * items: [{ ingredientId, quantity, reason, note }] → resolves to mapped results in request order.
 */
export async function saveStockItems(type, items) {
  const isCount = type === TRANSACTION_TYPES.COUNT;
  const apiItems = items.map((item) => ({
    ingredient_id: item.ingredientId,
    [isCount ? 'counted_quantity' : 'quantity']: Number(item.quantity),
    reason: item.reason,
    note: item.note?.trim() || undefined,
    image: item.image || undefined,
  }));

  let payload;
  if (isCount) {
    payload = USE_MOCK
      ? await createMockStockCounts({ items: apiItems })
      : await apiClient.post(API_ENDPOINTS.STOCK_COUNTS, { items: apiItems });
  } else {
    const body = { type, items: apiItems };
    payload = USE_MOCK
      ? await createMockStockTransactions(body)
      : await apiClient.post(API_ENDPOINTS.STOCK_TRANSACTIONS, body);
  }

  notifyInventoryChanged();
  return {
    message: payload?.message,
    data: (payload?.data ?? []).map(mapTransaction),
  };
}

const API_ITEM_FIELD = /^items\[(\d+)\]\.(\w+)$/;
const UI_FIELD = {
  ingredient_id: 'ingredientId',
  quantity: 'quantity',
  counted_quantity: 'quantity',
  reason: 'reason',
  note: 'reason',
};

/**
 * Turns API errors like { field: "items[1].quantity" } into { 1: { quantity: "..." } }
 * so the form can show them on the right row. Errors without an item path are skipped.
 */
export function mapItemErrors(apiErrors = []) {
  return apiErrors.reduce((result, error) => {
    const match = API_ITEM_FIELD.exec(error.field ?? '');
    if (!match) return result;
    const index = Number(match[1]);
    const field = UI_FIELD[match[2]] ?? match[2];
    result[index] = { ...result[index], [field]: error.message };
    return result;
  }, {});
}
