/**
 * Mock of GET /api/stock-alerts (docs/api/features/stock-alerts.md), built from the
 * inventory mock so that adding, editing, deleting or restoring an ingredient changes it.
 */
import { STOCK_STATUS } from '../../constants/stockStatus';
import { getMockIngredients } from './ingredientsMock';

const ALL_INGREDIENTS_LIMIT = Number.MAX_SAFE_INTEGER;

function getStockRatio({ quantity, minimum_stock }) {
  return minimum_stock <= 0 ? 0 : quantity / minimum_stock;
}

function compareAlerts(a, b) {
  const aIsLow = Number(a.status === STOCK_STATUS.LOW_STOCK);
  const bIsLow = Number(b.status === STOCK_STATUS.LOW_STOCK);
  return (
    aIsLow - bIsLow ||
    getStockRatio(a) - getStockRatio(b) ||
    a.name.localeCompare(b.name) ||
    a.id - b.id
  );
}

export async function getMockStockAlerts({ page, limit }) {
  const { data: ingredients } = await getMockIngredients({ limit: ALL_INGREDIENTS_LIMIT });
  const alerts = ingredients
    .filter((item) => item.status !== STOCK_STATUS.IN_STOCK)
    .sort(compareAlerts);

  const total = alerts.length;
  const outOfStock = alerts.filter((item) => item.status === STOCK_STATUS.OUT_OF_STOCK).length;
  const start = (page - 1) * limit;

  return {
    success: true,
    message: 'Success',
    data: {
      total,
      out_of_stock: outOfStock,
      low_stock: total - outOfStock,
      items: alerts.slice(start, start + limit).map((item) => ({
        ingredient_id: item.id,
        ingredient_code: item.code,
        ingredient_name: item.name,
        quantity: item.quantity,
        minimum_stock: item.minimum_stock,
        unit: item.unit,
        status: item.status,
      })),
    },
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}
