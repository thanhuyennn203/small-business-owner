import { QUANTITY_DECIMALS, QUANTITY_MAX, TRANSACTION_TYPES } from '../constants/stockTransaction';

export const STOCK_STATUS = {
  OUT_OF_STOCK: 'Out of Stock',
  LOW_STOCK: 'Low Stock',
  IN_STOCK: 'In Stock',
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
  return roundQuantity(input);
}

function countDecimals(value) {
  const [, decimals = ''] = String(value).split('.');
  return decimals.length;
}

/**
 * Same rules as the API: ingredient required, positive quantity (count may be 0),
 * at most 2 decimals, no negative result, no zero change, reason required.
 * Returns { field: message } for the invalid fields of one row.
 */
export function validateStockRow({ type, ingredient, quantity, reason }) {
  const errors = {};

  if (!ingredient) {
    errors.ingredientId = 'Choose an ingredient';
  }

  if (!hasValue(quantity)) {
    errors.quantity = 'Enter a quantity';
  } else {
    const input = Number(quantity);
    if (!Number.isFinite(input)) {
      errors.quantity = 'Enter a valid number';
    } else if (type === TRANSACTION_TYPES.COUNT ? input < 0 : input <= 0) {
      errors.quantity =
        type === TRANSACTION_TYPES.COUNT ? 'Count cannot be negative' : 'Must be greater than 0';
    } else if (countDecimals(quantity) > QUANTITY_DECIMALS || input > QUANTITY_MAX) {
      errors.quantity = 'Up to 2 decimal places';
    } else if (ingredient) {
      const newQuantity = calcNewQuantity(type, ingredient.quantity, input);
      if (newQuantity < 0) {
        errors.quantity = `Only ${roundQuantity(ingredient.quantity)} ${ingredient.unit} in stock`;
      } else if (newQuantity === roundQuantity(ingredient.quantity)) {
        errors.quantity = 'No change to record';
      }
    }
  }

  if (!reason) {
    errors.reason = 'Choose a reason';
  }

  return errors;
}
