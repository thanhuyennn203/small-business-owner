/**
 * In-memory mock of the stock API in docs/api/features/stock-transactions.md:
 *   POST /api/stock-transactions, POST /api/stock-counts, GET /api/stock-transactions
 * and the ingredient list (GET /api/ingredients). Data resets on page reload.
 * Remove this file once the backend is ready (set VITE_USE_MOCK=false).
 */
import dayjs from 'dayjs';
import {
  HISTORY_SORT,
  MAX_ITEMS_PER_REQUEST,
  REASONS,
  REASONS_BY_TYPE,
  SORT_ORDER,
  TRANSACTION_TYPES,
} from '../../constants/stockTransaction';
import { formatQuantity } from '../../utils/formatNumber';
import { validateDateRange } from '../../utils/stockHistoryFilters';
import { calcNewQuantity, getStockStatus, validateStockRow } from '../../utils/stockHelpers';
import { ApiError } from '../apiClient';

const MOCK_DELAY_MS = 400;
const MOCK_USER_NAME = 'Linh Tran';
const delay = () => new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));

// [id, code, name, category, unit, minimum_stock, opening quantity]
const INGREDIENT_ROWS = [
  [1, 'DAI-002-000001', 'Fresh Milk', 'Dairy', 'liters', 10, 12],
  [2, 'COF-001-000002', 'Espresso Blend', 'Coffee', 'kg', 3, 0],
  [3, 'SYR-004-000003', 'Caramel Syrup', 'Syrup & Sweeteners', 'bottles', 3, 3],
  [4, 'COF-001-000004', 'Arabica Beans', 'Coffee', 'kg', 5, 0],
  [5, 'DAI-002-000005', 'Whipping Cream', 'Dairy', 'liters', 4, 3],
  [6, 'TEA-003-000006', 'Jasmine Tea', 'Tea & Powder', 'kg', 1, 0.8],
  [7, 'PAC-005-000007', 'Paper Straws', 'Packaging', 'pcs', 300, 150],
  [8, 'COF-001-000008', 'Robusta Beans', 'Coffee', 'kg', 5, 2],
  [9, 'DAI-002-000009', 'Condensed Milk', 'Dairy', 'pcs', 12, 0],
  [10, 'TEA-003-000010', 'Matcha Powder', 'Tea & Powder', 'kg', 1, 1.5],
  [11, 'SYR-004-000011', 'Brown Sugar', 'Syrup & Sweeteners', 'kg', 2, 8],
  [12, 'TEA-003-000012', 'Cocoa Powder', 'Tea & Powder', 'kg', 1, 3.4],
  [13, 'SYR-004-000013', 'Vanilla Syrup', 'Syrup & Sweeteners', 'bottles', 2, 7],
  [14, 'PAC-005-000014', 'Plastic Cups 16oz', 'Packaging', 'pcs', 100, 0],
  [15, 'SYR-004-000015', 'Hazelnut Syrup', 'Syrup & Sweeteners', 'bottles', 2, 0, true],
];

const mockIngredients = INGREDIENT_ROWS.map(
  ([id, code, name, categoryName, unit, minimumStock, quantity, isDeleted = false]) => ({
    id,
    code,
    name,
    category_id: Number(code.split('-')[1]),
    category_name: categoryName,
    quantity,
    unit,
    minimum_stock: minimumStock,
    is_deleted: isDeleted,
  })
);

let mockTransactions = [];
let nextTransactionId = 1;

/** Applies one item the way the backend does: set before/after and update the ingredient. */
function applyItem(ingredient, type, quantity, reason, note, createdAt, image) {
  const before = ingredient.quantity;
  const after = calcNewQuantity(type, before, quantity);
  ingredient.quantity = after;
  const row = {
    transaction_id: nextTransactionId++,
    ingredient_id: ingredient.id,
    ingredient_code: ingredient.code,
    ingredient_name: ingredient.name,
    unit: ingredient.unit,
    type,
    quantity: Number(quantity),
    quantity_before: before,
    quantity_after: after,
    difference: Math.round((after - before) * 100) / 100,
    reason,
    note: note?.trim() || null,
    image: image || null,
    status: getStockStatus(after, ingredient.minimum_stock).key,
    created_at: createdAt,
    user_name: MOCK_USER_NAME,
  };
  mockTransactions.push(row);
  return row;
}

// Seed history, oldest first, so before/after chain correctly per ingredient.
[
  [15, 'IN', 4, 'purchase', 'Opening batch', '2026-12-10T02:00:00Z'],
  [15, 'OUT', 4, 'deleted', 'Deleted ingredient', '2026-12-11T09:00:00Z'],
  [9, 'IN', 24, 'purchase', '', '2026-12-12T03:00:00Z'],
  [7, 'OUT', 30, 'spoiled', 'Wet box', '2026-12-13T05:00:00Z'],
  [1, 'OUT', 8, 'usage', 'Weekend rush', '2026-12-14T09:45:00Z'],
  [13, 'COUNT', 6, 'daily_count', '', '2026-12-14T14:10:00Z'],
  [4, 'IN', 5, 'purchase', 'Supplier delivery', '2026-12-15T02:30:00Z'],
  [5, 'OUT', 1, 'spoiled', 'Expired', '2026-12-15T11:00:00Z'],
  [1, 'IN', 6, 'purchase', 'Dairy supplier', '2026-12-16T01:10:00Z'],
  [10, 'OUT', 0.3, 'usage', 'Afternoon shift', '2026-12-16T04:40:00Z'],
  [14, 'IN', 500, 'purchase', 'Weekly order', '2026-12-16T07:05:00Z'],
  [3, 'OUT', 2, 'usage', 'Evening shift', '2026-12-16T10:20:00Z'],
  [12, 'COUNT', 3, 'daily_count', 'End of day count', '2026-12-16T14:00:00Z'],
  [11, 'COUNT', 8, 'daily_count', 'Evening verification', '2026-12-16T14:30:00Z'],
  [4, 'OUT', 1.5, 'usage', 'Morning shift', '2026-12-17T01:30:00Z'],
  [8, 'IN', 10, 'purchase', 'Supplier delivery', '2026-12-17T02:15:00Z'],
  [1, 'OUT', 10, 'usage', 'Morning shift', '2026-12-17T03:42:00Z'],
].forEach(([id, type, quantity, reason, note, createdAt]) =>
  applyItem(
    mockIngredients.find((item) => item.id === id),
    type,
    quantity,
    reason,
    note,
    createdAt
  )
);

function withStatus(ingredient) {
  return {
    ...ingredient,
    status: getStockStatus(ingredient.quantity, ingredient.minimum_stock).key,
  };
}

/** GET /api/ingredients (active only) */
export async function getMockIngredients() {
  await delay();
  const active = mockIngredients.filter((item) => !item.is_deleted).map(withStatus);
  return {
    success: true,
    message: 'Success',
    data: active,
    meta: { page: 1, limit: 100, total: active.length, totalPages: 1 },
  };
}

/** GET /api/ingredients/:id (works for active and soft-deleted ingredients) */
export async function getMockIngredientById(id) {
  await delay();
  const ingredient = mockIngredients.find((item) => item.id === Number(id));
  if (!ingredient) {
    throw new ApiError({ status: 404, message: 'Ingredient not found' });
  }
  return {
    success: true,
    message: 'Success',
    data: withStatus(ingredient),
  };
}

const VALID_TYPES = new Set(Object.values(TRANSACTION_TYPES));
const VALID_REASONS = new Set(Object.values(REASONS));
const VALID_SORTS = new Set(Object.values(HISTORY_SORT));
const VALID_ORDERS = new Set(Object.values(SORT_ORDER));
const POSITIVE_INT_REGEX = /^\d+$/;

function validateHistoryQuery({ ingredient_id, type, reason, from, to, sort, order }) {
  const errors = [];

  if (ingredient_id !== undefined && ingredient_id !== '') {
    const rawId = String(ingredient_id);
    if (!POSITIVE_INT_REGEX.test(rawId) || Number(rawId) < 1) {
      errors.push({ field: 'ingredient_id', message: 'Ingredient id must be an integer' });
    }
  }
  if (type !== undefined && !VALID_TYPES.has(type)) {
    errors.push({ field: 'type', message: 'Type must be IN, OUT or COUNT' });
  }
  if (reason !== undefined && !VALID_REASONS.has(reason)) {
    errors.push({ field: 'reason', message: 'Invalid reason' });
  }
  if (validateDateRange(from, to)) {
    errors.push({ field: 'from', message: 'Invalid date range' });
  }
  if (sort !== undefined && !VALID_SORTS.has(sort)) {
    errors.push({ field: 'sort', message: 'Invalid sort field' });
  }
  if (order !== undefined && !VALID_ORDERS.has(order)) {
    errors.push({ field: 'order', message: 'Order must be asc or desc' });
  }

  if (errors.length > 0) {
    throw new ApiError({ status: 400, message: 'Validation failed', errors });
  }
}

/** GET /api/stock-transactions?ingredient_id&type&reason&from&to&sort&order&page&limit */
export async function getMockTransactions(params = {}) {
  await delay();
  validateHistoryQuery(params);

  const {
    page = 1,
    limit = 10,
    ingredient_id,
    type,
    reason,
    from,
    to,
    sort = HISTORY_SORT.CREATED_AT,
    order = SORT_ORDER.DESC,
  } = params;

  const filtered = mockTransactions.filter((row) => {
    const day = dayjs(row.created_at).format('YYYY-MM-DD');
    return (
      (!ingredient_id || row.ingredient_id === Number(ingredient_id)) &&
      (!type || row.type === type) &&
      (!reason || row.reason === reason) &&
      (!from || day >= from) &&
      (!to || day <= to)
    );
  });

  const direction = order === SORT_ORDER.ASC ? 1 : -1;
  const compare = (a, b) => {
    const primary =
      sort === HISTORY_SORT.INGREDIENT_NAME
        ? a.ingredient_name.localeCompare(b.ingredient_name)
        : new Date(a.created_at) - new Date(b.created_at);
    return (primary || a.transaction_id - b.transaction_id) * direction;
  };

  const sorted = [...filtered].sort(compare);
  const start = (page - 1) * limit;
  return {
    success: true,
    message: 'Success',
    data: sorted.slice(start, start + limit).map((row) => ({ ...row })),
    meta: {
      page,
      limit,
      total: sorted.length,
      totalPages: Math.max(1, Math.ceil(sorted.length / limit)),
    },
  };
}

const ROW_FIELD_TO_API = { ingredientId: 'ingredient_id', quantity: 'quantity', reason: 'reason' };

/** Shared batch logic: validate every item, then apply all or nothing. */
async function saveBatch(type, items, quantityField) {
  await delay();

  if (!Array.isArray(items) || items.length < 1 || items.length > MAX_ITEMS_PER_REQUEST) {
    throw new ApiError({
      status: 400,
      message: 'Validation failed',
      errors: [{ field: 'items', message: 'Items must contain 1 to 100 entries' }],
    });
  }

  const errors = [];
  const seen = new Set();
  items.forEach((item, index) => {
    const ingredient = mockIngredients.find((row) => row.id === Number(item.ingredient_id));
    if (item.ingredient_id && !ingredient) {
      throw new ApiError({ status: 404, message: 'Ingredient not found' });
    }
    if (seen.has(item.ingredient_id)) {
      errors.push({
        field: `items[${index}].ingredient_id`,
        message: 'Duplicate ingredient in request',
      });
    }
    seen.add(item.ingredient_id);

    const reason = item.reason ?? (type === TRANSACTION_TYPES.COUNT ? REASONS.DAILY_COUNT : null);
    if (reason && !REASONS_BY_TYPE[type].some((option) => option.value === reason)) {
      errors.push({ field: `items[${index}].reason`, message: 'Invalid reason for this type' });
    }
    // OUT stock check is reported separately below (first failing item only), like the API.
    const rowErrors = validateStockRow({
      type,
      ingredient: type === TRANSACTION_TYPES.OUT ? null : ingredient,
      quantity: item[quantityField],
      reason,
      note: item.note,
    });
    if (!ingredient) rowErrors.ingredientId = 'Ingredient is required';
    else delete rowErrors.ingredientId;
    Object.entries(rowErrors).forEach(([field, message]) => {
      const apiField = field === 'quantity' ? quantityField : ROW_FIELD_TO_API[field];
      errors.push({ field: `items[${index}].${apiField}`, message });
    });
  });

  if (errors.length > 0) {
    throw new ApiError({ status: 400, message: 'Validation failed', errors });
  }

  if (type === TRANSACTION_TYPES.OUT) {
    const failIndex = items.findIndex((item) => {
      const ingredient = mockIngredients.find((row) => row.id === item.ingredient_id);
      return Number(item.quantity) > ingredient.quantity;
    });
    if (failIndex >= 0) {
      const ingredient = mockIngredients.find((row) => row.id === items[failIndex].ingredient_id);
      throw new ApiError({
        status: 400,
        message: `Not enough stock for ${ingredient.name}. Available: ${formatQuantity(ingredient.quantity, ingredient.unit)}`,
        errors: [
          {
            field: `items[${failIndex}].quantity`,
            message: 'Quantity is more than available stock',
          },
        ],
      });
    }
  }

  const createdAt = new Date().toISOString();
  return items.map((item) => {
    const ingredient = mockIngredients.find((row) => row.id === item.ingredient_id);
    const reason = item.reason ?? REASONS.DAILY_COUNT;
    // eslint-disable-next-line no-unused-vars
    const { user_name, ...result } = applyItem(
      ingredient,
      type,
      item[quantityField],
      reason,
      item.note,
      createdAt,
      item.image
    );
    return result;
  });
}

/** POST /api/stock-transactions  { type: 'IN' | 'OUT', items: [{ ingredient_id, quantity, reason, note, image?}] } */
export async function createMockStockTransactions({ type, items }) {
  if (type === TRANSACTION_TYPES.COUNT) {
    await delay();
    throw new ApiError({ status: 400, message: 'Use /api/stock-counts for stock counts' });
  }
  if (type !== TRANSACTION_TYPES.IN && type !== TRANSACTION_TYPES.OUT) {
    await delay();
    throw new ApiError({
      status: 400,
      message: 'Validation failed',
      errors: [{ field: 'type', message: 'Type must be IN or OUT' }],
    });
  }
  const data = await saveBatch(type, items, 'quantity');
  return { success: true, message: `Stock ${type} saved`, data };
}

/** POST /api/stock-counts  { items: [{ ingredient_id, counted_quantity, reason, note, image? }] } */
export async function createMockStockCounts({ items }) {
  const data = await saveBatch(TRANSACTION_TYPES.COUNT, items, 'counted_quantity');
  return { success: true, message: 'Stock count saved', data };
}

const INITIAL_TRANSACTION_COUNT = mockTransactions.length;

/** Read-only snapshot for dashboardMock so Stock IN updates Dashboard live in mock mode. */
export function getMockStockSnapshot() {
  return {
    ingredients: mockIngredients.map(withStatus),
    transactions: mockTransactions.map((row) => ({ ...row })),
    initialTransactionCount: INITIAL_TRANSACTION_COUNT,
  };
}
