import { useStockAlerts } from '../../../hooks/useStockAlerts';
import styles from './StockAlerts.module.css';

/** Alert count that opens the pop-up. Hidden when no ingredient needs restocking. */
export function StockAlertBadge() {
  const { total, openStockAlerts } = useStockAlerts();
  if (total === 0) return null;

  const label = `${total} ${total === 1 ? 'ingredient needs' : 'ingredients need'} restocking`;

  // The badge sits inside a menu item, so its click and keys must not also trigger navigation
  const handleClick = (event) => {
    event.stopPropagation();
    openStockAlerts();
  };

  return (
    <button
      type="button"
      className={styles.badge}
      aria-label={`${label}. Open stock alerts`}
      aria-haspopup="dialog"
      title={label}
      onClick={handleClick}
      onKeyDown={(event) => event.stopPropagation()}
    >
      {total}
    </button>
  );
}
