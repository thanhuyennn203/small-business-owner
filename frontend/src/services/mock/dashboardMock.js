/**
 * Live mock data for GET /api/dashboard/summary and GET /api/dashboard/stock-movement
 * (docs/api/features/dashboard.md).
 * Derived from ./stockMock.js so ingredient IDs match StockTransactionModal and Stock IN/OUT
 * immediately refresh KPIs, Alert banner, charts, Low Stock Priority, and Recent Activities.
 */
import { STOCK_STATUS } from '../../constants/stockStatus';
import { REASONS, TRANSACTION_TYPES } from '../../constants/stockTransaction';
import { getMockStockSnapshot } from './stockMock';

const MOCK_DELAY_MS = 350;
const RESTOCK_LIMIT = 5;
const RECENT_ACTIVITIES_LIMIT = 6;
const DAY_MS = 24 * 60 * 60 * 1000;
const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;
const delay = () => new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));

/** Seeded 7-day baseline (oldest first, today last): 24 IN, 14 OUT */
const MOCK_DAILY_COUNTS = [
  { in_count: 4, out_count: 2 },
  { in_count: 2, out_count: 3 },
  { in_count: 6, out_count: 1 },
  { in_count: 3, out_count: 4 },
  { in_count: 5, out_count: 2 },
  { in_count: 1, out_count: 1 },
  { in_count: 3, out_count: 1 },
];

const BASE_IN_7D = MOCK_DAILY_COUNTS.reduce((sum, day) => sum + day.in_count, 0);
const BASE_OUT_7D = MOCK_DAILY_COUNTS.reduce((sum, day) => sum + day.out_count, 0);

function compareRestockPriority(left, right) {
  const leftRank = left.quantity <= 0 ? 0 : 1;
  const rightRank = right.quantity <= 0 ? 0 : 1;
  if (leftRank !== rightRank) return leftRank - rightRank;

  const leftRatio = left.minimum_stock <= 0 ? 0 : left.quantity / left.minimum_stock;
  const rightRatio = right.minimum_stock <= 0 ? 0 : right.quantity / right.minimum_stock;
  if (leftRatio !== rightRatio) return leftRatio - rightRatio;

  return left.name.localeCompare(right.name) || left.id - right.id;
}

function isDashboardActivity(row) {
  return (
    (row.type === TRANSACTION_TYPES.IN || row.type === TRANSACTION_TYPES.OUT) &&
    row.reason !== REASONS.DELETED
  );
}

function getSessionDeltas(transactions, initialTransactionCount) {
  let addedIn = 0;
  let addedOut = 0;
  transactions.slice(initialTransactionCount).forEach((row) => {
    if (!isDashboardActivity(row)) return;
    if (row.type === TRANSACTION_TYPES.IN) addedIn += 1;
    else if (row.type === TRANSACTION_TYPES.OUT) addedOut += 1;
  });
  return { addedIn, addedOut };
}

export async function getMockStockMovement() {
  await delay();
  const { transactions, initialTransactionCount } = getMockStockSnapshot();
  const { addedIn, addedOut } = getSessionDeltas(transactions, initialTransactionCount);
  const vietnamNow = Date.now() + VIETNAM_OFFSET_MS;

  return {
    success: true,
    message: 'Success',
    data: MOCK_DAILY_COUNTS.map((counts, index) => {
      const daysAgo = MOCK_DAILY_COUNTS.length - 1 - index;
      const isToday = daysAgo === 0;
      return {
        date: new Date(vietnamNow - daysAgo * DAY_MS).toISOString().slice(0, 10),
        in_count: counts.in_count + (isToday ? addedIn : 0),
        out_count: counts.out_count + (isToday ? addedOut : 0),
      };
    }),
  };
}

export async function getMockDashboardSummary() {
  await delay();
  const { ingredients, transactions, initialTransactionCount } = getMockStockSnapshot();
  const { addedIn, addedOut } = getSessionDeltas(transactions, initialTransactionCount);

  const activeIngredients = ingredients.filter((item) => !item.is_deleted);
  const categoryCount = new Set(activeIngredients.map((item) => item.category_id)).size;

  let inStock = 0;
  let lowStock = 0;
  let outOfStock = 0;
  const alertIngredients = [];

  activeIngredients.forEach((item) => {
    if (item.status === STOCK_STATUS.OUT_OF_STOCK) {
      outOfStock += 1;
      alertIngredients.push(item);
    } else if (item.status === STOCK_STATUS.LOW_STOCK) {
      lowStock += 1;
      alertIngredients.push(item);
    } else {
      inStock += 1;
    }
  });

  alertIngredients.sort(compareRestockPriority);

  const activityRows = transactions
    .filter(isDashboardActivity)
    .sort(
      (left, right) =>
        new Date(right.created_at) - new Date(left.created_at) ||
        right.transaction_id - left.transaction_id
    );

  const in7d = BASE_IN_7D + addedIn;
  const out7d = BASE_OUT_7D + addedOut;

  return {
    success: true,
    message: 'Success',
    data: {
      kpis: {
        total_active: activeIngredients.length,
        category_count: categoryCount,
        in_stock: inStock,
        low_stock: lowStock,
        out_of_stock: outOfStock,
        transactions_7d: in7d + out7d,
        in_7d: in7d,
        out_7d: out7d,
      },
      restock: {
        total: alertIngredients.length,
        items: alertIngredients.slice(0, RESTOCK_LIMIT).map((item) => ({
          ingredient_id: item.id,
          ingredient_code: item.code,
          ingredient_name: item.name,
          quantity: item.quantity,
          minimum_stock: item.minimum_stock,
          unit: item.unit,
          status: item.status,
        })),
      },
      recent_activities: activityRows.slice(0, RECENT_ACTIVITIES_LIMIT).map((row) => ({
        transaction_id: row.transaction_id,
        ingredient_id: row.ingredient_id,
        ingredient_name: row.ingredient_name,
        type: row.type,
        quantity: row.quantity,
        unit: row.unit,
        note: row.note,
        user_name: row.user_name,
        created_at: row.created_at,
      })),
    },
  };
}
