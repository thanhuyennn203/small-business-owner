import pool from '../config/db.js';

const VN_OFFSET_SECONDS = 7 * 60 * 60;
const VN_OFFSET_MS = VN_OFFSET_SECONDS * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MOVEMENT_DAYS = 7;

const formatUtcDate = (date) => {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

export const getStockMovement = async (now = new Date(), db = pool) => {
    // Shift current UTC timestamp to Vietnam timeline (UTC+7) to find "today" in Vietnam
    const vnNow = new Date(now.getTime() + VN_OFFSET_MS);
    const todayVnMidnightMs = Date.UTC(
        vnNow.getUTCFullYear(),
        vnNow.getUTCMonth(),
        vnNow.getUTCDate(),
    );

    // 7-day window in Vietnam time: [today - 6 days 00:00, tomorrow 00:00)
    const startVnMidnightMs = todayVnMidnightMs - (MOVEMENT_DAYS - 1) * DAY_MS;
    const endVnMidnightMs = todayVnMidnightMs + DAY_MS;

    // Convert window boundaries back to real UTC epoch seconds for MySQL index range scan
    const startEpochSeconds = (startVnMidnightMs - VN_OFFSET_MS) / 1000;
    const endEpochSeconds = (endVnMidnightMs - VN_OFFSET_MS) / 1000;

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

    // Build all 7 days (oldest first) and fill 0 for days without transactions
    return Array.from({ length: MOVEMENT_DAYS }, (_, index) => {
        const date = formatUtcDate(new Date(startVnMidnightMs + index * DAY_MS));
        const counts = countsByDate.get(date);

        return {
            date,
            in_count: counts?.in_count ?? 0,
            out_count: counts?.out_count ?? 0,
        };
    });
};
