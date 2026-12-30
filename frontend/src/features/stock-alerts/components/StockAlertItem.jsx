import { StockStatusTag } from '../../../components/common/StockStatusTag';
import { formatQuantity } from '../../../utils/formatNumber';
import { getStockStatus } from '../../../utils/stockHelpers';
import styles from './StockAlerts.module.css';

export function StockAlertItem({ item, onStockIn }) {
  const { ingredientName, ingredientCode, quantity, minimumStock, unit } = item;
  const { color } = getStockStatus(quantity, minimumStock);

  return (
    <li className={styles.item} style={{ '--alert-color': color }}>
      <div className={styles.ingredient}>
        <span className={styles.name}>{ingredientName}</span>
        <span className={styles.code}>{ingredientCode}</span>
      </div>
      <div className={styles.stock}>
        <span className={styles.quantity}>{formatQuantity(quantity, unit)}</span>
        <span className={styles.minimum}>Min. {formatQuantity(minimumStock, unit)}</span>
      </div>
      <div className={styles.status}>
        <StockStatusTag quantity={quantity} minimumStock={minimumStock} />
      </div>
      {onStockIn && (
        <div className={styles.action}>
          <button
            type="button"
            className={styles.stockInButton}
            onClick={() => onStockIn(item)}
            aria-label={`Stock IN ${ingredientName}`}
          >
            Stock IN
          </button>
        </div>
      )}
    </li>
  );
}
