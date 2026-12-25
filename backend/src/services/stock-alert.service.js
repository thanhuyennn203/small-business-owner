import pool from '../config/db.js';
import AppError from '../utils/AppError.js';
import { paginateMeta } from '../utils/response.js';

const ALERT_WHERE_SQL = `
  WHERE i.is_deleted = FALSE
    AND (i.quantity <= 0 OR i.quantity <= i.minimum_stock)
`;

const parsePositiveInteger = (value, defaultValue) => {
  if (value === undefined) {
    return defaultValue;
  }

  if (typeof value === 'number') {
    return Number.isInteger(value) ? value : NaN;
  }

  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return NaN;
  }

  return Number(value);
};

export const queryStockAlerts = async (
  { page = 1, limit = 10 } = {},
  db = pool,
) => {
  const offset = (page - 1) * limit;

  const [countRows] = await db.query(
    `
      SELECT
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN i.quantity <= 0 THEN 1 ELSE 0 END), 0) AS out_of_stock,
        COALESCE(
          SUM(
            CASE
              WHEN i.quantity > 0 AND i.quantity <= i.minimum_stock THEN 1
              ELSE 0
            END
          ),
          0
        ) AS low_stock
      FROM ingredients i
      ${ALERT_WHERE_SQL}
    `,
  );

  const counts = countRows[0];
  const total = Number(counts.total);
  const outOfStock = Number(counts.out_of_stock);
  const lowStock = Number(counts.low_stock);

  const [rows] = await db.query(
    `
      SELECT
        i.id AS ingredient_id,
        i.code AS ingredient_code,
        i.name AS ingredient_name,
        i.quantity,
        i.minimum_stock,
        i.unit,
        CASE
          WHEN i.quantity <= 0 THEN 'out_of_stock'
          ELSE 'low_stock'
        END AS status
      FROM ingredients i
      ${ALERT_WHERE_SQL}
      ORDER BY
        CASE WHEN i.quantity <= 0 THEN 0 ELSE 1 END ASC,
        CASE
          WHEN i.minimum_stock <= 0 THEN 0
          ELSE i.quantity / i.minimum_stock
        END ASC,
        i.name ASC,
        i.id ASC
      LIMIT ? OFFSET ?
    `,
    [limit, offset],
  );

  return {
    total,
    out_of_stock: outOfStock,
    low_stock: lowStock,
    items: rows.map((row) => ({
      ...row,
      quantity: Number(row.quantity),
      minimum_stock: Number(row.minimum_stock),
    })),
  };
};

export const getStockAlerts = async (query = {}) => {
  const page = parsePositiveInteger(query.page, 1);
  const limit = parsePositiveInteger(query.limit, 10);
  const errors = [];

  if (!Number.isSafeInteger(page) || page < 1) {
    errors.push({
      field: 'page',
      message: 'Page must be a positive integer',
    });
  }

  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    errors.push({
      field: 'limit',
      message: 'Limit must be an integer between 1 and 100',
    });
  }

  if (errors.length > 0) {
    throw new AppError('Validation failed', 400, errors);
  }

  const offset = (page - 1) * limit;
  if (!Number.isSafeInteger(offset)) {
    throw new AppError('Validation failed', 400, [
      {
        field: 'page',
        message: 'Page is too large',
      },
    ]);
  }

  const data = await queryStockAlerts({ page, limit });

  return {
    data,
    meta: paginateMeta({ page, limit, total: data.total }),
  };
};
