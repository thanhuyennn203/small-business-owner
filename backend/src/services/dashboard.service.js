import pool from '../config/db.js';
import { queryStockAlerts } from './stock-alert.service.js';

const VN_OFFSET_SECONDS = 7 * 60 * 60;
const VN_OFFSET_MS = VN_OFFSET_SECONDS * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const WINDOW_DAYS = 7;

const formatUtcDate = (date) => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Shared 7-day Vietnam (UTC+7) window: [today - 6 days 00:00, tomorrow 00:00)
const getVietnamWeekWindow = (now = new Date()) => {
  const vnNow = new Date(now.getTime() + VN_OFFSET_MS);
  const todayVnMidnightMs = Date.UTC(
    vnNow.getUTCFullYear(),
    vnNow.getUTCMonth(),
    vnNow.getUTCDate(),
  );
  const startVnMidnightMs = todayVnMidnightMs - (WINDOW_DAYS - 1) * DAY_MS;
  const endVnMidnightMs = todayVnMidnightMs + DAY_MS;

  return {
    startVnMidnightMs,
    startEpochSeconds: (startVnMidnightMs - VN_OFFSET_MS) / 1000,
    endEpochSeconds: (endVnMidnightMs - VN_OFFSET_MS) / 1000,
  };
};

export const getStockMovement = async (now = new Date(), db = pool) => {
  const { startVnMidnightMs, startEpochSeconds, endEpochSeconds } =
    getVietnamWeekWindow(now);

  const [rows] = await db.query(
    `
      SELECT
        DATE_FORMAT(
          DATE_ADD(
            '1970-01-01',
            INTERVAL FLOOR((UNIX_TIMESTAMP(st.created_at) + ?) / 86400) DAY
          ),
          '%Y-%m-%d'
        ) AS movement_date,
        COALESCE(SUM(CASE WHEN st.type = 'IN' THEN 1 ELSE 0 END), 0) AS in_count,
        COALESCE(SUM(CASE WHEN st.type = 'OUT' THEN 1 ELSE 0 END), 0) AS out_count
      FROM stock_transactions st
      WHERE st.created_at >= FROM_UNIXTIME(?)
        AND st.created_at < FROM_UNIXTIME(?)
        AND st.type IN ('IN', 'OUT')
        AND st.reason <> 'deleted'
      GROUP BY movement_date
      ORDER BY movement_date ASC
    `,
    [VN_OFFSET_SECONDS, startEpochSeconds, endEpochSeconds],
  );

  const countsByDate = new Map(
    rows.map((row) => [
      row.movement_date,
      {
        in_count: Number(row.in_count),
        out_count: Number(row.out_count),
      },
    ]),
  );

  return Array.from({ length: WINDOW_DAYS }, (_, index) => {
    const date = formatUtcDate(new Date(startVnMidnightMs + index * DAY_MS));
    const counts = countsByDate.get(date);

    return {
      date,
      in_count: counts?.in_count ?? 0,
      out_count: counts?.out_count ?? 0,
    };
  });
};

export const getDashboardSummary = async (now = new Date(), db = pool) => {
  const { startEpochSeconds, endEpochSeconds } = getVietnamWeekWindow(now);

  const [[activeRows], [transactionRows], [recentActivities], restock] =
    await Promise.all([
      db.query(`
        SELECT
          COUNT(*) AS total_active,
          COUNT(DISTINCT category_id) AS category_count,
          COALESCE(SUM(CASE WHEN quantity > minimum_stock THEN 1 ELSE 0 END), 0) AS in_stock,
          COALESCE(SUM(CASE WHEN quantity > 0 AND quantity <= minimum_stock THEN 1 ELSE 0 END), 0) AS low_stock,
          COALESCE(SUM(CASE WHEN quantity <= 0 THEN 1 ELSE 0 END), 0) AS out_of_stock
        FROM ingredients
        WHERE is_deleted = FALSE
      `),
      db.query(
        `SELECT
           COALESCE(SUM(CASE WHEN type = 'IN' THEN 1 ELSE 0 END), 0) AS in_7d,
           COALESCE(SUM(CASE WHEN type = 'OUT' THEN 1 ELSE 0 END), 0) AS out_7d
         FROM stock_transactions
         WHERE created_at >= FROM_UNIXTIME(?)
           AND created_at < FROM_UNIXTIME(?)
           AND type IN ('IN', 'OUT')
           AND reason <> 'deleted'`,
        [startEpochSeconds, endEpochSeconds],
      ),
      db.query(
        `SELECT
           st.id AS transaction_id,
           st.ingredient_id,
           i.name AS ingredient_name,
           st.type,
           st.quantity,
           i.unit,
           st.note,
           u.name AS user_name,
           st.created_at
         FROM stock_transactions st
         INNER JOIN ingredients i ON i.id = st.ingredient_id
         INNER JOIN users u ON u.id = st.user_id
         WHERE st.type IN ('IN', 'OUT')
           AND st.reason <> 'deleted'
         ORDER BY st.created_at DESC, st.id DESC
         LIMIT 6`,
      ),
      queryStockAlerts({ page: 1, limit: 5 }, db),
    ]);

  const in7d = Number(transactionRows[0].in_7d);
  const out7d = Number(transactionRows[0].out_7d);
  const active = activeRows[0];

  return {
    kpis: {
      total_active: Number(active.total_active),
      category_count: Number(active.category_count),
      in_stock: Number(active.in_stock),
      low_stock: Number(active.low_stock),
      out_of_stock: Number(active.out_of_stock),
      transactions_7d: in7d + out7d,
      in_7d: in7d,
      out_7d: out7d,
    },
    restock: {
      total: restock.total,
      items: restock.items,
    },
    recent_activities: recentActivities.map((row) => ({
      ...row,
      quantity: Number(row.quantity),
    })),
  };
};
