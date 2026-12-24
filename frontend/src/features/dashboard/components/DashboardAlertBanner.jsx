import { CloseOutlined, WarningOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';
import { formatRestockBannerSummary } from '../../../utils/dashboardHelpers';
import styles from './Dashboard.module.css';

export function DashboardAlertBanner({ restock, isDismissed, onDismiss }) {
  const total = Number(restock?.total ?? 0);
  if (isDismissed || total <= 0) return null;

  const heading =
    total === 1 ? '1 ingredient needs restocking' : `${total} ingredients need restocking`;
  const summaryText = formatRestockBannerSummary(restock);

  return (
    <section className={styles.alertBanner} role="status" aria-live="polite">
      <div className={styles.alertContent}>
        <span className={styles.alertIcon} aria-hidden="true">
          <WarningOutlined />
        </span>
        <div className={styles.alertCopy}>
          <p className={styles.alertTitle}>{heading}</p>
          <p className={styles.alertSummary}>{summaryText}</p>
        </div>
      </div>

      <div className={styles.alertActions}>
        <Link className={styles.alertLink} to={ROUTES.INVENTORY}>
          View inventory
        </Link>
        <button
          type="button"
          className={styles.dismissButton}
          onClick={onDismiss}
          aria-label="Dismiss restock alert"
          title="Dismiss alert"
        >
          <CloseOutlined aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
