import { Pie, PieChart } from 'recharts';
import { EmptyState } from '../../../components/common/EmptyState';
import { STOCK_STATUS } from '../../../constants/stockStatus';
import { calcSharePercent } from '../../../utils/dashboardHelpers';
import styles from './DashboardCharts.module.css';

/** Same colors as StockStatusTag. `key` is also the field name in `kpis`. */
const STATUSES = [
  { key: STOCK_STATUS.IN_STOCK, label: 'In Stock', fill: 'var(--color-status-in-text)' },
  { key: STOCK_STATUS.LOW_STOCK, label: 'Low Stock', fill: 'var(--color-status-low-text)' },
  { key: STOCK_STATUS.OUT_OF_STOCK, label: 'Out of Stock', fill: 'var(--color-status-out-text)' },
];

/** Share of in stock, low stock and out of stock items, from `kpis` of the dashboard summary. */
export function StockStatusChart({ kpis }) {
  const statuses = STATUSES.map((status) => ({ ...status, count: kpis[status.key] }));
  const total = statuses.reduce((sum, status) => sum + status.count, 0);
  const slices = statuses.filter((status) => status.count > 0);

  return (
    <section className={styles.chartCard} aria-labelledby="stock-status-title">
      <h2 id="stock-status-title" className={styles.chartTitle}>
        Stock status
      </h2>

      {total === 0 ? (
        <EmptyState description="No active ingredients" />
      ) : (
        <div className={styles.statusBody}>
          <div className={styles.donut}>
            {/* The list below has the same numbers as text */}
            <div aria-hidden="true">
              <PieChart width={170} height={170} accessibilityLayer={false}>
                <Pie
                  data={slices}
                  dataKey="count"
                  nameKey="label"
                  innerRadius={56}
                  outerRadius={76}
                  startAngle={90}
                  endAngle={-270}
                  paddingAngle={slices.length > 1 ? 2 : 0}
                  stroke="none"
                  rootTabIndex={-1}
                  isAnimationActive={false}
                />
              </PieChart>
            </div>
            <p className={styles.donutCenter}>
              <strong>{total}</strong>
              {total === 1 ? 'active item' : 'active items'}
            </p>
          </div>

          <ul className={styles.statusList}>
            {statuses.map((status) => (
              <li key={status.key}>
                <span className={styles.statusDot} style={{ background: status.fill }} />
                <span className={styles.statusLabel}>{status.label}</span>
                <strong>{status.count}</strong>
                <span className={styles.statusPercent}>
                  {calcSharePercent(status.count, total)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
