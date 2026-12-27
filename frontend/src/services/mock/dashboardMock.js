/**
 * Mock data for GET /api/dashboard/summary and GET /api/dashboard/stock-movement (docs/api/features/dashboard.md).
 * Numbers strictly satisfy all dashboard invariants and match Figma screen 04 Dashboard:
 * - total_active (14) = in_stock (7) + low_stock (5) + out_of_stock (2)
 * - transactions_7d (38) = in_7d (24) + out_7d (14)
 * - restock.total (7) = low_stock (5) + out_of_stock (2); restock.items capped at 5
 * - stock-movement has 7 days ending today (UTC+7); its totals match in_7d and out_7d
 * - recent_activities has 6 latest IN/OUT rows (no COUNT, no deleted)
 */
import { STOCK_STATUS } from '../../constants/stockStatus';
import { TRANSACTION_TYPES } from '../../constants/stockTransaction';

const MOCK_DELAY_MS = 350;
const delay = () => new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));

const MOCK_DASHBOARD_SUMMARY = {
  kpis: {
    total_active: 14,
    category_count: 5,
    in_stock: 7,
    low_stock: 5,
    out_of_stock: 2,
    transactions_7d: 38,
    in_7d: 24,
    out_7d: 14,
  },
  restock: {
    total: 7,
    items: [
      {
        ingredient_id: 2,
        ingredient_code: 'COF-001-000002',
        ingredient_name: 'Espresso Blend',
        quantity: 0,
        minimum_stock: 3,
        unit: 'kg',
        status: STOCK_STATUS.OUT_OF_STOCK,
      },
      {
        ingredient_id: 6,
        ingredient_code: 'DAI-003-000006',
        ingredient_name: 'Fresh Milk',
        quantity: 0,
        minimum_stock: 10,
        unit: 'liters',
        status: STOCK_STATUS.OUT_OF_STOCK,
      },
      {
        ingredient_id: 3,
        ingredient_code: 'SYR-004-000003',
        ingredient_name: 'Caramel Syrup',
        quantity: 1,
        minimum_stock: 3,
        unit: 'bottles',
        status: STOCK_STATUS.LOW_STOCK,
      },
      {
        ingredient_id: 7,
        ingredient_code: 'PAC-005-000007',
        ingredient_name: 'Paper Straws',
        quantity: 120,
        minimum_stock: 300,
        unit: 'pcs',
        status: STOCK_STATUS.LOW_STOCK,
      },
      {
        ingredient_id: 5,
        ingredient_code: 'DAI-003-000005',
        ingredient_name: 'Whipping Cream',
        quantity: 2,
        minimum_stock: 4,
        unit: 'liters',
        status: STOCK_STATUS.LOW_STOCK,
      },
    ],
  },
  recent_activities: [
    {
      transaction_id: 120,
      ingredient_id: 6,
      ingredient_name: 'Fresh Milk',
      type: TRANSACTION_TYPES.OUT,
      quantity: 4,
      unit: 'liters',
      note: 'Morning shift',
      user_name: 'Linh Tran',
      created_at: '2026-12-24T03:42:00.000Z',
    },
    {
      transaction_id: 119,
      ingredient_id: 8,
      ingredient_name: 'Robusta Beans',
      type: TRANSACTION_TYPES.IN,
      quantity: 10,
      unit: 'kg',
      note: 'Supplier delivery',
      user_name: 'Linh Tran',
      created_at: '2026-12-24T02:15:00.000Z',
    },
    {
      transaction_id: 118,
      ingredient_id: 4,
      ingredient_name: 'Arabica Beans',
      type: TRANSACTION_TYPES.OUT,
      quantity: 1.5,
      unit: 'kg',
      note: 'Morning shift',
      user_name: 'Linh Tran',
      created_at: '2026-12-24T01:30:00.000Z',
    },
    {
      transaction_id: 117,
      ingredient_id: 3,
      ingredient_name: 'Caramel Syrup',
      type: TRANSACTION_TYPES.OUT,
      quantity: 2,
      unit: 'bottles',
      note: 'Evening shift',
      user_name: 'Linh Tran',
      created_at: '2026-12-23T10:20:00.000Z',
    },
    {
      transaction_id: 116,
      ingredient_id: 14,
      ingredient_name: 'Plastic Cups 16oz',
      type: TRANSACTION_TYPES.IN,
      quantity: 500,
      unit: 'pcs',
      note: 'Weekly order',
      user_name: 'Linh Tran',
      created_at: '2026-12-23T07:05:00.000Z',
    },
    {
      transaction_id: 115,
      ingredient_id: 10,
      ingredient_name: 'Matcha Powder',
      type: TRANSACTION_TYPES.OUT,
      quantity: 0.3,
      unit: 'kg',
      note: 'Afternoon shift',
      user_name: 'Linh Tran',
      created_at: '2026-12-23T04:40:00.000Z',
    },
  ],
};

/** Oldest first, today last */
const MOCK_DAILY_COUNTS = [
  { in_count: 4, out_count: 2 },
  { in_count: 2, out_count: 3 },
  { in_count: 6, out_count: 1 },
  { in_count: 3, out_count: 4 },
  { in_count: 5, out_count: 2 },
  { in_count: 1, out_count: 1 },
  { in_count: 3, out_count: 1 },
];

const DAY_MS = 24 * 60 * 60 * 1000;
const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;

export async function getMockStockMovement() {
  await delay();
  const vietnamNow = Date.now() + VIETNAM_OFFSET_MS;
  return {
    success: true,
    message: 'Success',
    data: MOCK_DAILY_COUNTS.map((counts, index) => {
      const daysAgo = MOCK_DAILY_COUNTS.length - 1 - index;
      return {
        date: new Date(vietnamNow - daysAgo * DAY_MS).toISOString().slice(0, 10),
        ...counts,
      };
    }),
  };
}

export async function getMockDashboardSummary() {
  await delay();
  return {
    success: true,
    message: 'Success',
    data: {
      kpis: { ...MOCK_DASHBOARD_SUMMARY.kpis },
      restock: {
        total: MOCK_DASHBOARD_SUMMARY.restock.total,
        items: MOCK_DASHBOARD_SUMMARY.restock.items.map((item) => ({ ...item })),
      },
      recent_activities: MOCK_DASHBOARD_SUMMARY.recent_activities.map((item) => ({ ...item })),
    },
  };
}
