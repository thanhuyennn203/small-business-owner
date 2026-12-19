/**
 * In-memory mock for the stock transaction API (SBO-50).
 * Shapes follow the ingredient API on SBO-36 (snake_case). The transaction fields
 * quantity_before, quantity_after and reason are assumed until the backend publishes its contract.
 * Data resets on page reload.
 */
import { TRANSACTION_TYPES } from '../../constants/stockTransaction';
import { calcNewQuantity, roundQuantity, validateStockRow } from '../../utils/stockHelpers';
import { ApiError } from '../apiClient';

const MOCK_DELAY_MS = 400;
const MOCK_USER = { id: 1, name: 'Linh Tran' };

const delay = () => new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));

const mockIngredients = [
  {
    id: 1,
    name: 'Fresh Milk',
    category_id: 2,
    category_name: 'Dairy',
    quantity: 0,
    unit: 'liters',
    minimum_stock: 10,
  },
  {
    id: 2,
    name: 'Espresso Blend',
    category_id: 1,
    category_name: 'Coffee',
    quantity: 0,
    unit: 'kg',
    minimum_stock: 3,
  },
  {
    id: 3,
    name: 'Caramel Syrup',
    category_id: 4,
    category_name: 'Syrup & Sweeteners',
    quantity: 1,
    unit: 'bottles',
    minimum_stock: 3,
  },
  {
    id: 4,
    name: 'Arabica Beans',
    category_id: 1,
    category_name: 'Coffee',
    quantity: 3.5,
    unit: 'kg',
    minimum_stock: 5,
  },
  {
    id: 5,
    name: 'Whipping Cream',
    category_id: 2,
    category_name: 'Dairy',
    quantity: 2,
    unit: 'liters',
    minimum_stock: 4,
  },
  {
    id: 6,
    name: 'Jasmine Tea',
    category_id: 3,
    category_name: 'Tea & Powder',
    quantity: 0.8,
    unit: 'kg',
    minimum_stock: 1,
  },
  {
    id: 7,
    name: 'Paper Straws',
    category_id: 5,
    category_name: 'Packaging',
    quantity: 120,
    unit: 'pcs',
    minimum_stock: 300,
  },
  {
    id: 8,
    name: 'Robusta Beans',
    category_id: 1,
    category_name: 'Coffee',
    quantity: 12,
    unit: 'kg',
    minimum_stock: 5,
  },
  {
    id: 9,
    name: 'Condensed Milk',
    category_id: 2,
    category_name: 'Dairy',
    quantity: 24,
    unit: 'pcs',
    minimum_stock: 12,
  },
  {
    id: 10,
    name: 'Matcha Powder',
    category_id: 3,
    category_name: 'Tea & Powder',
    quantity: 1.2,
    unit: 'kg',
    minimum_stock: 1,
  },
  {
    id: 11,
    name: 'Brown Sugar',
    category_id: 4,
    category_name: 'Syrup & Sweeteners',
    quantity: 8,
    unit: 'kg',
    minimum_stock: 2,
  },
  {
    id: 12,
    name: 'Cocoa Powder',
    category_id: 3,
    category_name: 'Tea & Powder',
    quantity: 3,
    unit: 'kg',
    minimum_stock: 1,
  },
  {
    id: 13,
    name: 'Vanilla Syrup',
    category_id: 4,
    category_name: 'Syrup & Sweeteners',
    quantity: 6,
    unit: 'bottles',
    minimum_stock: 2,
  },
  {
    id: 14,
    name: 'Plastic Cups 16oz',
    category_id: 5,
    category_name: 'Packaging',
    quantity: 500,
    unit: 'pcs',
    minimum_stock: 100,
  },
];

let nextTransactionId = 100;

function seedTransaction(id, ingredientId, type, quantity, before, reason, note, createdAt) {
  const ingredient = mockIngredients.find((item) => item.id === ingredientId);
  return {
    id,
    ingredient_id: ingredientId,
    ingredient_name: ingredient.name,
    unit: ingredient.unit,
    user_id: MOCK_USER.id,
    user_name: MOCK_USER.name,
    type,
    quantity,
    quantity_before: before,
    quantity_after: calcNewQuantity(type, before, quantity),
    reason,
    note,
    created_at: createdAt,
  };
}

// Newest first, matching the API sort order.
let mockTransactions = [
  seedTransaction(14, 1, 'OUT', 4, 4, 'USED', 'Morning shift', '2026-12-17T10:42:00+07:00'),
  seedTransaction(13, 8, 'IN', 10, 2, 'PURCHASE', 'Supplier delivery', '2026-12-17T09:15:00+07:00'),
  seedTransaction(12, 4, 'OUT', 1.5, 5, 'USED', 'Morning shift', '2026-12-17T08:30:00+07:00'),
  seedTransaction(11, 3, 'OUT', 2, 3, 'USED', 'Evening shift', '2026-12-16T17:20:00+07:00'),
  seedTransaction(
    10,
    12,
    'COUNT',
    3,
    3.4,
    'STOCK_COUNT',
    'End of day count',
    '2026-12-16T21:00:00+07:00'
  ),
  seedTransaction(9, 14, 'IN', 500, 0, 'PURCHASE', 'Weekly order', '2026-12-16T14:05:00+07:00'),
  seedTransaction(8, 10, 'OUT', 0.3, 1.5, 'USED', 'Afternoon shift', '2026-12-16T11:40:00+07:00'),
  seedTransaction(7, 1, 'IN', 6, 2, 'PURCHASE', 'Dairy supplier', '2026-12-16T08:10:00+07:00'),
  seedTransaction(6, 5, 'OUT', 1, 3, 'EXPIRED', 'Evening shift', '2026-12-15T18:00:00+07:00'),
  seedTransaction(5, 4, 'IN', 5, 0, 'PURCHASE', 'Supplier delivery', '2026-12-15T09:30:00+07:00'),
  seedTransaction(4, 1, 'OUT', 8, 10, 'USED', 'Weekend rush', '2026-12-14T16:45:00+07:00'),
  seedTransaction(3, 13, 'COUNT', 6, 7, 'STOCK_COUNT', '', '2026-12-14T21:10:00+07:00'),
  seedTransaction(2, 7, 'OUT', 30, 150, 'DAMAGED', 'Wet box', '2026-12-13T12:00:00+07:00'),
  seedTransaction(1, 9, 'IN', 24, 0, 'PURCHASE', '', '2026-12-12T10:00:00+07:00'),
].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

/** GET /api/ingredients?limit=100 */
export async function getMockIngredients() {
  await delay();
  return {
    success: true,
    message: 'Success',
    data: mockIngredients.map((item) => ({ ...item })),
    meta: { page: 1, limit: 100, total: mockIngredients.length, totalPages: 1 },
  };
}

/** GET /api/stock-transactions?page=&limit=&type=&ingredient_id= */
export async function getMockTransactions({ page = 1, limit = 10, type, ingredient_id } = {}) {
  await delay();
  const filtered = mockTransactions.filter(
    (item) =>
      (!type || item.type === type) &&
      (!ingredient_id || item.ingredient_id === Number(ingredient_id))
  );
  const start = (page - 1) * limit;
  return {
    success: true,
    message: 'Success',
    data: filtered.slice(start, start + limit).map((item) => ({ ...item })),
    meta: {
      page,
      limit,
      total: filtered.length,
      totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
    },
  };
}

/** POST /api/stock-transactions  body: { ingredient_id, type, quantity, reason, note } */
export async function createMockTransaction(body) {
  await delay();
  const ingredient = mockIngredients.find((item) => item.id === Number(body.ingredient_id));

  if (!Object.values(TRANSACTION_TYPES).includes(body.type)) {
    throw new ApiError({
      status: 400,
      message: 'Validation failed',
      errors: [{ field: 'type', message: 'Type must be IN, OUT or COUNT' }],
    });
  }
  if (body.ingredient_id && !ingredient) {
    throw new ApiError({ status: 404, message: 'Ingredient not found' });
  }

  const fieldErrors = validateStockRow({ ...body, ingredient });
  const errors = Object.entries(fieldErrors).map(([field, message]) => ({
    field: field === 'ingredientId' ? 'ingredient_id' : field,
    message,
  }));
  if (errors.length > 0) {
    throw new ApiError({ status: 400, message: 'Validation failed', errors });
  }

  const before = ingredient.quantity;
  const after = calcNewQuantity(body.type, before, body.quantity);
  ingredient.quantity = after;

  const transaction = {
    id: nextTransactionId++,
    ingredient_id: ingredient.id,
    ingredient_name: ingredient.name,
    unit: ingredient.unit,
    user_id: MOCK_USER.id,
    user_name: MOCK_USER.name,
    type: body.type,
    quantity: roundQuantity(body.quantity),
    quantity_before: before,
    quantity_after: after,
    reason: body.reason,
    note: body.note || '',
    created_at: new Date().toISOString(),
  };
  mockTransactions = [transaction, ...mockTransactions];

  return { success: true, message: 'Stock updated', data: { ...transaction } };
}
