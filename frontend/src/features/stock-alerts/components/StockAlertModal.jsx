import { Alert, Button, Modal } from 'antd';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { ExportButton } from '../../../components/common/ExportButton';
import { PageLoader } from '../../../components/common/PageLoader';
import { useRestockExport } from '../hooks/useRestockExport';
import { StockAlertItem } from './StockAlertItem';
import styles from './StockAlerts.module.css';

/** Pop-up with the low and out-of-stock ingredients. alertList comes from useStockAlertList. */
export function StockAlertModal({ open, alertList, onClose, onStockIn }) {
  const { total, items, hasMore, isLoading, error, isLoadingMore, loadMoreError, retry, loadMore } =
    alertList;
  const { isExporting, startExport } = useRestockExport();

  const renderContent = () => {
    if (isLoading) return <PageLoader />;
    if (error) {
      return <ErrorState title="Failed to load stock alerts" error={error} onRetry={retry} />;
    }
    if (items.length === 0) return <EmptyState description="No ingredient needs restocking." />;

    return (
      <>
        <div className={styles.toolbar}>
          <p className={styles.summary}>
            Showing {items.length} of {total}
          </p>
          <ExportButton isExporting={isExporting} onExport={startExport} />
        </div>
        <ul className={styles.list}>
          {items.map((item) => (
            <StockAlertItem key={item.ingredientId} item={item} onStockIn={onStockIn} />
          ))}
        </ul>
        {loadMoreError && <Alert type="error" showIcon title={loadMoreError.message} />}
        {hasMore && (
          <Button block loading={isLoadingMore} onClick={loadMore}>
            Load more
          </Button>
        )}
      </>
    );
  };

  return (
    <Modal
      open={open}
      title="Stock alerts"
      width="min(680px, calc(100vw - 2rem))"
      footer={null}
      destroyOnHidden
      onCancel={onClose}
    >
      <div className={styles.content}>{renderContent()}</div>
    </Modal>
  );
}
