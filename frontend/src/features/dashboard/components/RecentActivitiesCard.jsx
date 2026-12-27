import { Link } from 'react-router-dom';
import { EmptyState } from '../../../components/common/EmptyState';
import { ROUTES } from '../../../constants/routes';
import { TRANSACTION_TYPES } from '../../../constants/stockTransaction';
import { formatActivitySubtitle, formatActivityTime } from '../../../utils/dashboardHelpers';
import { formatDateTime } from '../../../utils/formatDateTime';
import { formatQuantity } from '../../../utils/formatNumber';
import styles from './DashboardLists.module.css';

const MAX_RECENT_ACTIVITIES = 6;

export function RecentActivitiesCard({ activities = [] }) {
  const visibleActivities = Array.isArray(activities)
    ? activities.slice(0, MAX_RECENT_ACTIVITIES)
    : [];

  const renderBody = () => {
    if (visibleActivities.length === 0) {
      return <EmptyState description="No stock activity yet." />;
    }

    return (
      <ul className={styles.activityList}>
        {visibleActivities.map((item) => {
          const isIn = item.type === TRANSACTION_TYPES.IN;
          const subtitle = formatActivitySubtitle(item.note, item.user_name);

          return (
            <li key={item.transaction_id} className={styles.activityRow}>
              <span className={`${styles.typePill} ${isIn ? styles.typeIn : styles.typeOut}`}>
                {item.type}
              </span>

              <div className={styles.activityContent}>
                <span className={styles.activityHeading}>
                  <span className={styles.activityName} title={item.ingredient_name}>
                    {item.ingredient_name}
                  </span>
                  <span className={styles.activityQuantity}>
                    · {formatQuantity(item.quantity, item.unit)}
                  </span>
                </span>
                <span className={styles.activitySubtitle}>{subtitle}</span>
              </div>

              <time
                className={styles.activityTime}
                dateTime={item.created_at}
                title={formatDateTime(item.created_at)}
              >
                {formatActivityTime(item.created_at)}
              </time>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <article className={styles.card} aria-labelledby="dashboard-recent-activities-heading">
      <div className={styles.cardHeader}>
        <h2 id="dashboard-recent-activities-heading" className={styles.cardTitle}>
          Recent Activities
        </h2>
        <Link className={styles.headerAction} to={ROUTES.HISTORY}>
          View history
        </Link>
      </div>

      {renderBody()}
    </article>
  );
}
