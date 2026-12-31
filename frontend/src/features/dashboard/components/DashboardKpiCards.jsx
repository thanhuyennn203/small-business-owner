import { CloseCircleOutlined, FallOutlined, InboxOutlined, SwapOutlined } from '@ant-design/icons';
import { calcSharePercent } from '../../../utils/dashboardHelpers';
import styles from './Dashboard.module.css';

const RING_RADIUS = 23;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function KpiRing({ percent, toneClass, label }) {
  const offset = RING_CIRCUMFERENCE * (1 - percent / 100);

  return (
    <div
      className={`${styles.kpiRing} ${toneClass}`}
      role="img"
      aria-label={`${label}: ${percent}%`}
    >
      <svg className={styles.kpiRingSvg} viewBox="0 0 56 56" aria-hidden="true">
        <circle className={styles.kpiRingTrack} cx="28" cy="28" r={RING_RADIUS} />
        <circle
          className={styles.kpiRingArc}
          cx="28"
          cy="28"
          r={RING_RADIUS}
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={offset}
        />
      </svg>
      <span className={styles.kpiRingText}>{percent}%</span>
    </div>
  );
}

export function DashboardKpiCards({ kpis }) {
  const totalActive = Number(kpis?.total_active ?? 0);
  const categoryCount = Number(kpis?.category_count ?? 0);
  const lowStock = Number(kpis?.low_stock ?? 0);
  const outOfStock = Number(kpis?.out_of_stock ?? 0);
  const transactions7d = Number(kpis?.transactions_7d ?? 0);
  const in7d = Number(kpis?.in_7d ?? 0);
  const out7d = Number(kpis?.out_7d ?? 0);

  const categoryLabel = categoryCount === 1 ? 'category' : 'categories';

  const cards = [
    {
      key: 'total-active',
      title: 'Total Active Items',
      value: totalActive,
      subtitle: `Across ${categoryCount} ${categoryLabel}`,
      percent: totalActive > 0 ? 100 : 0,
      ringLabel: 'Active inventory share',
      toneClass: styles.toneTotal,
      icon: <InboxOutlined aria-hidden="true" />,
    },
    {
      key: 'low-stock',
      title: 'Low Stock',
      value: lowStock,
      subtitle: 'At or below minimum',
      percent: calcSharePercent(lowStock, totalActive),
      ringLabel: 'Low stock share',
      toneClass: styles.toneLow,
      icon: <FallOutlined aria-hidden="true" />,
    },
    {
      key: 'out-of-stock',
      title: 'Out of Stock',
      value: outOfStock,
      subtitle: 'Restock before opening',
      percent: calcSharePercent(outOfStock, totalActive),
      ringLabel: 'Out of stock share',
      toneClass: styles.toneOut,
      icon: <CloseCircleOutlined aria-hidden="true" />,
    },
    {
      key: 'transactions-week',
      title: 'Transactions Last 7 Days',
      value: transactions7d,
      subtitle: `${in7d} IN · ${out7d} OUT`,
      percent: calcSharePercent(in7d, transactions7d),
      ringLabel: 'Stock IN share of transactions in the last 7 days',
      toneClass: styles.toneTransactions,
      icon: <SwapOutlined aria-hidden="true" />,
    },
  ];

  return (
    <section className={styles.kpiGrid} aria-label="Key inventory numbers">
      {cards.map((card) => (
        <article key={card.key} className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={`${styles.kpiIcon} ${card.toneClass}`}>{card.icon}</span>
            <h2 className={styles.kpiLabel}>{card.title}</h2>
          </div>

          <div className={styles.kpiBody}>
            <div className={styles.kpiMetric}>
              <span className={styles.kpiValue}>{card.value}</span>
              <span className={styles.kpiSubtitle}>{card.subtitle}</span>
            </div>
            <KpiRing percent={card.percent} toneClass={card.toneClass} label={card.ringLabel} />
          </div>
        </article>
      ))}
    </section>
  );
}
