import { Alert, Button, Grid } from 'antd';
import dayjs from 'dayjs';
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { PageLoader } from '../../../components/common/PageLoader';
import styles from './DashboardCharts.module.css';

const SERIES = [
  { key: 'in_count', label: 'Stock IN', color: 'var(--color-primary)' },
  { key: 'out_count', label: 'Stock OUT', color: 'var(--color-taupe)' },
];

const CHART_MARGIN = { top: 12, right: 4, bottom: 0, left: 0 };
const AXIS_TICK = { fill: 'var(--color-text-secondary)', fontSize: 12 };
/** Keeps a readable 0–4 axis when the week is empty or nearly empty */
const Y_DOMAIN = [0, (dataMax) => Math.max(4, dataMax)];

/** "Fri 11" on one line, or weekday above day number when the screen is narrow */
function DayTick({ x, y, payload, isStacked }) {
  const day = dayjs(payload.value);
  return (
    <text x={x} y={y} dy={12} textAnchor="middle" {...AXIS_TICK}>
      {isStacked ? (
        <>
          <tspan x={x}>{day.format('ddd')}</tspan>
          <tspan x={x} dy={15}>
            {day.format('D')}
          </tspan>
        </>
      ) : (
        day.format('ddd D')
      )}
    </text>
  );
}

function MovementTooltip({ active, payload }) {
  const day = active ? payload?.[0]?.payload : null;
  if (!day) return null;

  return (
    <div className={styles.tooltip}>
      <p className={styles.tooltipTitle}>{dayjs(day.date).format('ddd, DD MMM YYYY')}</p>
      {SERIES.map((series) => (
        <p key={series.key} className={styles.tooltipRow}>
          <span className={styles.barKey} style={{ background: series.color }} />
          {series.label}
          <strong>{day[series.key]}</strong>
        </p>
      ))}
    </div>
  );
}

/** Same numbers as the bars, for screen readers */
function MovementTable({ days }) {
  return (
    <table className={styles.visuallyHidden}>
      <caption>Stock IN and OUT transactions per day</caption>
      <thead>
        <tr>
          <th scope="col">Day</th>
          {SERIES.map((series) => (
            <th key={series.key} scope="col">
              {series.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {days.map((day) => (
          <tr key={day.date}>
            <th scope="row">{dayjs(day.date).format('ddd, DD MMM')}</th>
            {SERIES.map((series) => (
              <td key={series.key}>{day[series.key]}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function MovementBars({ days }) {
  const { sm } = Grid.useBreakpoint();
  const totals = SERIES.map((series) => ({
    ...series,
    total: days.reduce((sum, day) => sum + day[series.key], 0),
  }));
  const isEmptyWeek = totals.every((series) => series.total === 0);

  return (
    <>
      <div className={styles.barArea}>
        <BarChart
          responsive
          className={styles.barChart}
          data={days}
          margin={CHART_MARGIN}
          barGap={4}
          aria-label="Stock IN and OUT transactions per day"
        >
          <CartesianGrid vertical={false} stroke="var(--color-border)" />
          <XAxis
            dataKey="date"
            interval={0}
            height={sm ? 28 : 40}
            tickLine={false}
            axisLine={{ stroke: 'var(--color-border-field)' }}
            tick={<DayTick isStacked={!sm} />}
          />
          <YAxis
            width={28}
            allowDecimals={false}
            domain={Y_DOMAIN}
            tickLine={false}
            axisLine={false}
            tick={AXIS_TICK}
          />
          <Tooltip
            content={<MovementTooltip />}
            cursor={{ fill: 'var(--color-surface-page)', stroke: 'none' }}
            isAnimationActive={false}
          />
          {SERIES.map((series) => (
            <Bar
              key={series.key}
              dataKey={series.key}
              name={series.label}
              fill={series.color}
              maxBarSize={14}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
        {isEmptyWeek && (
          <p className={styles.emptyWeek}>
            <span>No stock movement in the last 7 days</span>
          </p>
        )}
      </div>

      <ul className={styles.barLegend}>
        {totals.map((series) => (
          <li key={series.key}>
            <span className={styles.barKey} style={{ background: series.color }} />
            {series.label} ({series.total})
          </li>
        ))}
      </ul>

      <MovementTable days={days} />
    </>
  );
}

/** Stock IN vs OUT per day for the last 7 days. Counts transactions, not quantities. */
export function StockMovementChart({ days, isLoading, error, onRetry }) {
  const renderContent = () => {
    if (isLoading) return <PageLoader />;
    if (error && days.length === 0) {
      return <ErrorState title="Failed to load stock movement" error={error} onRetry={onRetry} />;
    }
    if (days.length === 0) return <EmptyState description="No stock movement data" />;
    return (
      <>
        {/* A failed refresh keeps the last chart on screen */}
        {error && (
          <Alert
            type="error"
            showIcon
            role="alert"
            title={
              <>
                Could not refresh. Showing the last loaded data.{' '}
                <Button
                  color="primary"
                  variant="link"
                  size="small"
                  className={styles.retryLink}
                  onClick={onRetry}
                >
                  Try Again
                </Button>
              </>
            }
          />
        )}
        <MovementBars days={days} />
      </>
    );
  };

  return (
    <section className={styles.chartCard} aria-labelledby="stock-movement-title">
      <div className={styles.chartHeader}>
        <div>
          <h2 id="stock-movement-title" className={styles.chartTitle}>
            Stock IN vs OUT
          </h2>
          <p className={styles.chartSubtitle}>Number of transactions per day</p>
        </div>
        <span className={styles.periodTag}>Last 7 days</span>
      </div>
      {renderContent()}
    </section>
  );
}
