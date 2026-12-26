import { CheckCircleOutlined } from '@ant-design/icons';
import { ErrorState } from '../../../components/common/ErrorState';
import { PageLoader } from '../../../components/common/PageLoader';
import { StockStatusTag } from '../../../components/common/StockStatusTag';
import { formatQuantity } from '../../../utils/formatNumber';
import styles from './DashboardLists.module.css';

const MAX_PRIORITY_ITEMS = 5;

export function LowStockPriorityCard({
  items = [],
  isLoading = false,
  error = null,
  onRetry,
  onStockIn,
  onViewAll,
}) {
  const visibleItems = Array.isArray(items) ? items.slice(0, MAX_PRIORITY_ITEMS) : [];

  const renderBody = () => {
    if (isLoading) {
      return <PageLoader />;
    }

    if (error) {
      return <ErrorState title="Failed to load restock priority" error={error} onRetry={onRetry} />;
    }

    if (visibleItems.length === 0) {
      return (
        <div className={styles.healthyEmpty} role="status">
          <span className={styles.healthyIcon} aria-hidden="true">
            <CheckCircleOutlined />
          </span>
          <p className={styles.healthyText}>Everything is above its minimum level</p>
        </div>
      );
    }

    return (
      <div className={styles.tableWrap}>
        <table className={styles.priorityTable}>
          <thead>
            <tr>
              <th scope="col">Ingredient</th>
              <th scope="col">Current / Min</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className={styles.srOnly}>Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visibleItems.map((item) => (
              <tr key={item.ingredient_id}>
                <td className={styles.ingredientCell}>{item.ingredient_name}</td>
                <td className={styles.stockCell}>
                  {formatQuantity(item.quantity)} / {formatQuantity(item.minimum_stock, item.unit)}
                </td>
                <td className={styles.statusCell}>
                  <StockStatusTag quantity={item.quantity} minimumStock={item.minimum_stock} />
                </td>
                <td className={styles.actionCell}>
                  <button
                    type="button"
                    className={styles.stockInButton}
                    onClick={() => onStockIn?.(item)}
                    aria-label={`Stock IN ${item.ingredient_name}`}
                  >
                    Stock IN
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <article className={styles.card} aria-labelledby="dashboard-low-stock-heading">
      <div className={styles.cardHeader}>
        <h2 id="dashboard-low-stock-heading" className={styles.cardTitle}>
          Low Stock Priority
        </h2>
        <button
          type="button"
          className={styles.headerAction}
          aria-haspopup="dialog"
          onClick={onViewAll}
        >
          View all
        </button>
      </div>

      {renderBody()}
    </article>
  );
}
