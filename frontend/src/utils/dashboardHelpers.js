import { STOCK_STATUS } from '../constants/stockStatus';

/** Returns time-of-day greeting in the user's local timezone. */
export function getGreetingByHour(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/** Extracts the first word of the user's display name for greeting copy. */
export function getDisplayFirstName(user) {
  const rawName = typeof user?.name === 'string' ? user.name.trim() : '';
  if (!rawName) return 'there';
  return rawName.split(/\s+/)[0];
}

/**
 * Computes rounded percentage share (0–100).
 * Returns 0 when the divisor is 0 or invalid (docs/api/features/dashboard.md).
 */
export function calcSharePercent(part, total) {
  const numerator = Number(part);
  const denominator = Number(total);
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return 0;
  }
  const percent = Math.round((numerator / denominator) * 100);
  return Math.max(0, Math.min(100, percent));
}

/**
 * Formats the restock alert banner details from `restock` in GET /api/dashboard/summary:
 *   "Out of stock: Fresh Milk, Espresso Blend · Low stock: Caramel Syrup, Paper Straws, Whipping Cream and 2 more"
 */
export function formatRestockBannerSummary(restock) {
  const total = Number(restock?.total ?? 0);
  const items = Array.isArray(restock?.items) ? restock.items : [];

  if (total <= 0) return '';

  const outOfStockNames = items
    .filter((item) => item.status === STOCK_STATUS.OUT_OF_STOCK)
    .map((item) => item.ingredient_name)
    .filter(Boolean);

  const lowStockNames = items
    .filter((item) => item.status === STOCK_STATUS.LOW_STOCK)
    .map((item) => item.ingredient_name)
    .filter(Boolean);

  const parts = [];
  if (outOfStockNames.length > 0) {
    parts.push(`Out of stock: ${outOfStockNames.join(', ')}`);
  }
  if (lowStockNames.length > 0) {
    parts.push(`Low stock: ${lowStockNames.join(', ')}`);
  }

  const remaining = Math.max(0, total - items.length);
  if (parts.length === 0) {
    return `${total} ${total === 1 ? 'ingredient is' : 'ingredients are'} at or below minimum stock.`;
  }

  const baseText = parts.join(' · ');
  return remaining > 0 ? `${baseText} and ${remaining} more` : baseText;
}
