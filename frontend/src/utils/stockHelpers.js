import {
  QUANTITY_DECIMALS,
  QUANTITY_MAX,
  REASONS,
  TRANSACTION_TYPES,
} from '../constants/stockTransaction';
import { formatQuantity } from './formatNumber';

/** Same codes and rule as the API (conventions §5). */
export const STOCK_STATUS = {
  OUT_OF_STOCK: 'out_of_stock',
  LOW_STOCK: 'low_stock',
  IN_STOCK: 'in_stock',
};

export function getStockStatus(quantity, minimumStock) {
  const current = Number(quantity);
  const minimum = Number(minimumStock);
  if (current <= 0) return STOCK_STATUS.OUT_OF_STOCK;
  if (current <= minimum) return STOCK_STATUS.LOW_STOCK;
  return STOCK_STATUS.IN_STOCK;
}

/** Round to 2 decimals to avoid float noise such as 0.1 + 0.2. */
export function roundQuantity(value) {
  return Math.round(Number(value) * 100) / 100;
}

export function hasValue(value) {
  return value !== null && value !== undefined && value !== '';
}

/** Quantity after the transaction, or null while the input is empty. */
export function calcNewQuantity(type, currentQuantity, inputQuantity) {
  if (!hasValue(inputQuantity)) return null;
  const current = Number(currentQuantity);
  const input = Number(inputQuantity);
  if (type === TRANSACTION_TYPES.IN) return roundQuantity(current + input);
  if (type === TRANSACTION_TYPES.OUT) return roundQuantity(current - input);
  return roundQuantity(input); // COUNT: the counted amount becomes the new stock
}

function countDecimals(value) {
  const [, decimals = ''] = String(value).split('.');
  return decimals.length;
}

/**
 * Client copy of the API validation for one item (stock-transactions.md, Validation).
 * Returns { field: message } for the invalid fields of the row.
 */
export function validateStockRow({ type, ingredient, quantity, reason, note }) {
  const errors = {};
  const isCount = type === TRANSACTION_TYPES.COUNT;

  if (!ingredient) {
    errors.ingredientId = 'Ingredient is required';
  }

  if (!hasValue(quantity)) {
    errors.quantity = isCount ? 'Enter the counted quantity' : 'Enter a quantity';
  } else {
    const input = Number(quantity);
    if (!Number.isFinite(input)) {
      errors.quantity = 'Enter a valid number';
    } else if (isCount ? input < 0 : input <= 0) {
      errors.quantity = isCount
        ? 'Counted quantity must be 0 or greater'
        : 'Quantity must be greater than 0';
    } else if (countDecimals(quantity) > QUANTITY_DECIMALS || input > QUANTITY_MAX) {
      errors.quantity = 'Up to 2 decimal places';
    } else if (type === TRANSACTION_TYPES.OUT && ingredient && input > ingredient.quantity) {
      errors.quantity = `Only ${formatQuantity(ingredient.quantity, ingredient.unit)} in stock`;
    }
  }

  // COUNT reason is optional on the API (defaults to daily_count); the UI always preselects one.
  if (!isCount && !reason) {
    errors.reason = 'Reason is required';
  } else if (reason === REASONS.OTHER && !note?.trim()) {
    errors.reason = 'Note is required when reason is Other';
  }

  return errors;
}
