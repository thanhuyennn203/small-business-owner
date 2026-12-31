import pool from '../config/db.js';
import AppError from '../utils/AppError.js';
import { paginateMeta } from '../utils/response.js';
import { getImageValidationError } from './upload.service.js';
import { withImageMutation } from '../utils/image-cleanup-lock.js';

const TYPES = ['IN', 'OUT', 'COUNT'];
const REASONS = {
  IN: ['purchase', 'other'],
  OUT: ['usage', 'spoiled', 'other', 'deleted'],
  COUNT: ['daily_count', 'correction'],
};
const MAX_QUANTITY = 99999999.99;

const invalid = (errors, message = 'Validation failed') => {
  throw new AppError(message, 400, errors);
};

const isQuantity = (value, allowZero) =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= (allowZero ? 0 : Number.MIN_VALUE) &&
  value <= MAX_QUANTITY &&
  /^\d+(\.\d{1,2})?$/.test(String(value));

const validateItems = async (items, type, quantityField) => {
  if (!Array.isArray(items) || items.length < 1 || items.length > 100) {
    invalid([
      { field: 'items', message: 'Items must contain 1 to 100 entries' },
    ]);
  }

  const errors = [];
  const seen = new Set();
  const normalized = items.map((item, index) => {
    const prefix = `items[${index}]`;
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      errors.push({ field: prefix, message: 'Item must be an object' });
      return null;
    }

    const ingredientId = item.ingredient_id;
    if (
      !Number.isSafeInteger(ingredientId) ||
      ingredientId < 1 ||
      ingredientId > 2147483647
    ) {
      errors.push({
        field: `${prefix}.ingredient_id`,
        message: 'Ingredient is required',
      });
    } else if (seen.has(ingredientId)) {
      errors.push({
        field: `${prefix}.ingredient_id`,
        message: 'Duplicate ingredient in request',
      });
    } else {
      seen.add(ingredientId);
    }

    const quantity = item[quantityField];
    if (!isQuantity(quantity, type === 'COUNT')) {
      errors.push({
        field: `${prefix}.${quantityField}`,
        message:
          type === 'COUNT'
            ? 'Counted quantity must be 0 or greater, with at most 2 decimals'
            : 'Quantity must be greater than 0, with at most 2 decimals',
      });
    }

    const reason =
      item.reason ?? (type === 'COUNT' ? 'daily_count' : undefined);
    if (!REASONS[type].includes(reason) || reason === 'deleted') {
      errors.push({
        field: `${prefix}.reason`,
        message:
          reason === undefined
            ? 'Reason is required'
            : 'Invalid reason for this type',
      });
    }

    const note = item.note;
    if (note !== undefined && note !== null && typeof note !== 'string') {
      errors.push({
        field: `${prefix}.note`,
        message: 'Note must be a string',
      });
    } else if (typeof note === 'string' && note.length > 255) {
      errors.push({
        field: `${prefix}.note`,
        message: 'Note must be at most 255 characters',
      });
    } else if (reason === 'other' && !note?.trim()) {
      errors.push({
        field: `${prefix}.note`,
        message: 'Note is required when reason is other',
      });
    }

    return {
      ingredient_id: ingredientId,
      quantity,
      reason,
      note: typeof note === 'string' ? note.trim() || null : null,
      image: item.image ?? null,
    };
  });

  for (const [index, item] of normalized.entries()) {
    if (!item) continue;

    const imageError = await getImageValidationError(
      item.image,
      'transaction',
      `items[${index}].image`,
    );

    if (imageError) {
      errors.push(imageError);
    }
  }

  if (errors.length) invalid(errors);
  return normalized;
};

const statusFor = (quantity, minimumStock) => {
  if (quantity <= 0) return 'out_of_stock';
  if (quantity <= minimumStock) return 'low_stock';
  return 'in_stock';
};

const saveBatchInternal = async (type, items, userId) => {
  if (!Number.isSafeInteger(userId) || userId < 1)
    throw new AppError('Unauthorized', 401);
  const quantityField = type === 'COUNT' ? 'counted_quantity' : 'quantity';
  const normalized = await validateItems(items, type, quantityField);
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const [users] = await connection.query(
      'SELECT id FROM users WHERE id = ? FOR SHARE',
      [userId],
    );
    if (!users.length) throw new AppError('Unauthorized', 401);

    const ids = [...new Set(normalized.map((item) => item.ingredient_id))].sort(
      (a, b) => a - b,
    );
    const placeholders = ids.map(() => '?').join(', ');
    const [rows] = await connection.query(
      `SELECT id, quantity, minimum_stock, name, unit, is_deleted
       FROM ingredients WHERE id IN (${placeholders}) ORDER BY id ASC FOR UPDATE`,
      ids,
    );
    const byId = new Map(rows.map((row) => [row.id, row]));
    for (const item of normalized) {
      const ingredient = byId.get(item.ingredient_id);
      if (!ingredient)
        throw new AppError('Ingredient not found', 404, [
          {
            field: `items[${normalized.indexOf(item)}].ingredient_id`,
            message: 'Ingredient not found',
          },
        ]);
      if (ingredient.is_deleted)
        throw new AppError('Ingredient is deleted', 400, [
          {
            field: `items[${normalized.indexOf(item)}].ingredient_id`,
            message: 'Ingredient is deleted',
          },
        ]);
    }

    const results = [];
    for (let index = 0; index < normalized.length; index += 1) {
      const item = normalized[index];
      const ingredient = byId.get(item.ingredient_id);
      const before = Number(ingredient.quantity);
      const quantity = item.quantity;
      if (type === 'OUT' && quantity > before) {
        throw new AppError(
          `Not enough stock for ${ingredient.name}. Available: ${before} ${ingredient.unit}`,
          400,
          [
            {
              field: `items[${index}].quantity`,
              message: 'Quantity is more than available stock',
            },
          ],
        );
      }
      const after =
        type === 'IN'
          ? Math.round((before + quantity) * 100) / 100
          : type === 'OUT'
            ? Math.round((before - quantity) * 100) / 100
            : quantity;
      if (after > MAX_QUANTITY) {
        throw new AppError('Invalid transaction data', 400, [
          {
            field: `items[${index}].${quantityField}`,
            message: 'Resulting stock exceeds maximum allowed value',
          },
        ]);
      }

      await connection.query(
        'UPDATE ingredients SET quantity = ? WHERE id = ?',
        [after, item.ingredient_id],
      );
      const [insert] = await connection.query(
        `INSERT INTO stock_transactions
          (ingredient_id, user_id, type, quantity, quantity_before, quantity_after, reason, note, image)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.ingredient_id,
          userId,
          type,
          quantity,
          before,
          after,
          item.reason,
          item.note,
          item.image,
        ],
      );
      const [createdRows] = await connection.query(
        `SELECT st.id AS transaction_id, st.ingredient_id,
                i.code AS ingredient_code, i.name AS ingredient_name, i.unit,
                st.type, st.quantity, st.quantity_before, st.quantity_after,
                st.quantity_after - st.quantity_before AS difference,
                st.reason, st.note, st.image, st.created_at
         FROM stock_transactions st JOIN ingredients i ON i.id = st.ingredient_id
         WHERE st.id = ?`,
        [insert.insertId],
      );
      results.push({
        ...createdRows[0],
        status: statusFor(after, Number(ingredient.minimum_stock)),
      });
      ingredient.quantity = after;
    }

    await connection.commit();
    return results;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
const saveBatch = withImageMutation(saveBatchInternal);

export const createTransactions = async (body, userId) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    invalid([{ field: 'body', message: 'Request body must be an object' }]);
  }
  if (body.type !== 'IN' && body.type !== 'OUT') {
    invalid([
      {
        field: 'type',
        message:
          body.type === 'COUNT'
            ? 'Use /api/stock-counts for stock counts'
            : 'Type must be IN or OUT',
      },
    ]);
  }
  return saveBatch(body.type, body.items, userId);
};

export const createCounts = async (body, userId) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    invalid([{ field: 'body', message: 'Request body must be an object' }]);
  }
  return saveBatch('COUNT', body.items, userId);
};

export const getAll = async (query = {}) => {
  const errors = [];
  const parseIntParam = (name, fallback) => {
    const raw = query[name];
    if (raw === undefined) return fallback;
    if (typeof raw !== 'string' || !/^\d+$/.test(raw)) return NaN;
    return Number(raw);
  };
  const page = parseIntParam('page', 1);
  const limit = parseIntParam('limit', 10);
  if (!Number.isSafeInteger(page) || page < 1)
    errors.push({ field: 'page', message: 'Page must be a positive integer' });
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100)
    errors.push({
      field: 'limit',
      message: 'Limit must be an integer between 1 and 100',
    });

  const ingredientId =
    query.ingredient_id === undefined ? null : parseIntParam('ingredient_id');
  if (
    ingredientId !== null &&
    (!Number.isSafeInteger(ingredientId) ||
      ingredientId < 1 ||
      ingredientId > 2147483647)
  ) {
    errors.push({
      field: 'ingredient_id',
      message: 'Ingredient id must be a positive integer',
    });
  }

  if (query.type !== undefined && !TYPES.includes(query.type)) {
    errors.push({ field: 'type', message: 'Type must be IN, OUT or COUNT' });
  }

  const validReasons = [...new Set(Object.values(REASONS).flat())];
  if (query.reason !== undefined && !validReasons.includes(query.reason)) {
    errors.push({ field: 'reason', message: 'Invalid reason' });
  }

  const isValidDate = (value) => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  };
  for (const field of ['from', 'to']) {
    if (query[field] !== undefined && !isValidDate(query[field])) {
      errors.push({
        field,
        message: `${field} must be a valid date in YYYY-MM-DD format`,
      });
    }
  }
  if (
    query.from !== undefined &&
    query.to !== undefined &&
    isValidDate(query.from) &&
    isValidDate(query.to) &&
    query.from > query.to
  ) {
    errors.push({
      field: 'from',
      message: 'From date cannot be after to date',
    });
  }

  const sort = query.sort ?? 'created_at';
  const order = query.order ?? 'desc';
  if (!['created_at', 'ingredient_name'].includes(sort)) {
    errors.push({ field: 'sort', message: 'Invalid sort field' });
  }
  if (!['asc', 'desc'].includes(order)) {
    errors.push({ field: 'order', message: 'Order must be asc or desc' });
  }

  if (errors.length) invalid(errors);

  const where = [];
  const params = [];
  if (ingredientId !== null) {
    where.push('st.ingredient_id = ?');
    params.push(ingredientId);
  }
  if (query.type !== undefined) {
    where.push('st.type = ?');
    params.push(query.type);
  }
  if (query.reason !== undefined) {
    where.push('st.reason = ?');
    params.push(query.reason);
  }
  if (query.from !== undefined) {
    where.push('st.created_at >= ?');
    params.push(query.from);
  }
  if (query.to !== undefined) {
    where.push('st.created_at < DATE_ADD(?, INTERVAL 1 DAY)');
    params.push(query.to);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const sortColumn = sort === 'ingredient_name' ? 'i.name' : 'st.created_at';
  const direction = order === 'asc' ? 'ASC' : 'DESC';

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM stock_transactions st
     JOIN ingredients i ON i.id = st.ingredient_id
     JOIN users u ON u.id = st.user_id
     ${whereSql}`,
    params,
  );
  const total = Number(countRows[0].total);
  const offset = (page - 1) * limit;
  if (!Number.isSafeInteger(offset))
    invalid([{ field: 'page', message: 'Page is too large' }]);
  const [rows] = await pool.query(
    `SELECT st.id AS transaction_id, st.ingredient_id,
            i.code AS ingredient_code, i.name AS ingredient_name, i.unit,
            st.type, st.quantity, st.quantity_before, st.quantity_after,
            st.quantity_after - st.quantity_before AS difference,
            st.reason, st.note, st.image, st.created_at, u.name AS user_name,
              CASE WHEN st.quantity_after <= 0 THEN 'out_of_stock'
                   WHEN st.quantity_after <= i.minimum_stock THEN 'low_stock'
                 ELSE 'in_stock' END AS status
     FROM stock_transactions st
     JOIN ingredients i ON i.id = st.ingredient_id
     JOIN users u ON u.id = st.user_id
     ${whereSql}
     ORDER BY ${sortColumn} ${direction}, st.id ${direction}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  return { data: rows, meta: paginateMeta({ page, limit, total }) };
};
