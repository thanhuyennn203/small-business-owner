import { STOCK_STATUS } from '../constants/stockStatus';

export function getStockStatus(quantity, minimumStock) {
  const current = Number(quantity);
  const minimum = Number(minimumStock);

  if (current <= 0) {
    return { key: STOCK_STATUS.OUT_OF_STOCK, label: 'Out of stock', color: 'var(--color-error)' };
  }
  if (current <= minimum) {
    return { key: STOCK_STATUS.LOW_STOCK, label: 'Low stock', color: 'var(--color-warning)' };
  }
  return { key: STOCK_STATUS.IN_STOCK, label: 'In stock', color: 'var(--color-success)' };
}

export function formatQuantity(value) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(Number(value) || 0);
}

export function formatInventoryDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const now = new Date();
  const isSameDay = (left, right) =>
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate();

  if (isSameDay(date, now)) {
    const time = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(date);
    return `Today ${time}`;
  }

  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (isSameDay(date, yesterday)) return 'Yesterday';

  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
  }).format(date);
}
