import { ArrowLeftOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import { Button, Card, DatePicker, Space, Tag } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { PageLoader } from '../../../components/common/PageLoader';
import { PageHeader } from '../../../components/layout/PageHeader';
import { formatQuantity } from '../../../utils/formatNumber';
import styles from '../components/StockHistory.module.css';
import { StockTransactionModal } from '../components/StockTransactionModal';
import { TransactionTable } from '../components/TransactionTable';
import { useStockIngredientDetail } from '../hooks/useStockIngredientDetail';
import { useStockIngredients } from '../hooks/useStockIngredients';
import { useStockTransactions } from '../hooks/useStockTransactions';

const IS_MOCK_MODE = import.meta.env.VITE_USE_MOCK === 'true';
const DATE_FORMAT = 'YYYY-MM-DD';
const FILTER_KEYS = ['ingredientId', 'type', 'reason', 'from', 'to', 'sort', 'order'];

/**
 * Filters live in the URL, e.g. /history?ingredientId=3&type=OUT&from=2026-12-01,
 * so Inventory can link to one ingredient's history (including soft-deleted items).
 */
export function StockHistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [detailRefreshTick, setDetailRefreshTick] = useState(0);

  const filters = Object.fromEntries(
    FILTER_KEYS.map((key) => [key, searchParams.get(key) || undefined])
  );
  filters.ingredientId = Number(filters.ingredientId) || undefined;
  const hasFilters = FILTER_KEYS.some((key) => searchParams.get(key));

  const { transactions, meta, isLoading, error, handlePageChange, refetch } =
    useStockTransactions(filters);
  const { ingredients, refetch: refetchIngredients } = useStockIngredients();
  const {
    ingredient: selectedIngredient,
    isLoading: isLoadingIngredient,
    error: selectedIngredientError,
  } = useStockIngredientDetail(filters.ingredientId, detailRefreshTick);

  const handleFiltersChange = (nextFilters) => {
    const params = Object.fromEntries(
      Object.entries(nextFilters)
        .filter(([, value]) => value !== undefined && value !== null && value !== '')
        .map(([key, value]) => [key, String(value)])
    );
    setSearchParams(params);
  };

  const handleClearFilters = () => setSearchParams({});

  const handleClearIngredient = () =>
    handleFiltersChange({
      ...filters,
      ingredientId: undefined,
    });

  const handleDateChange = (range) =>
    handleFiltersChange({
      ...filters,
      from: range?.[0]?.format(DATE_FORMAT),
      to: range?.[1]?.format(DATE_FORMAT),
    });

  const handleStockSaved = () => {
    refetch();
    refetchIngredients();
    if (filters.ingredientId) {
      setDetailRefreshTick((current) => current + 1);
    }
  };

  const renderContent = () => {
    if (error) {
      return <ErrorState title="Failed to load stock history" error={error} onRetry={refetch} />;
    }
    if (isLoading && transactions.length === 0 && !hasFilters) {
      return <PageLoader />;
    }
    if (!isLoading && meta.total === 0 && !hasFilters) {
      return (
        <EmptyState
          description="No stock transactions recorded yet."
          actionText="Update stock"
          onAction={() => setIsModalOpen(true)}
        />
      );
    }
    return (
      <TransactionTable
        transactions={transactions}
        meta={meta}
        isLoading={isLoading}
        ingredients={ingredients}
        filters={filters}
        hasFilters={hasFilters}
        onFiltersChange={handleFiltersChange}
        onClearFilters={handleClearFilters}
        onPageChange={handlePageChange}
      />
    );
  };

  return (
    <main className={styles.page}>
      <PageHeader
        title="Stock History"
        description="Every stock IN, OUT and count, who recorded it and when."
        actions={
          <>
            {IS_MOCK_MODE && <Tag color="gold">Mock Mode</Tag>}
            <Button
              icon={<ReloadOutlined />}
              onClick={refetch}
              loading={isLoading}
              aria-label="Refresh stock history"
            >
              Refresh
            </Button>
            <Button type="primary" onClick={() => setIsModalOpen(true)}>
              Update stock
            </Button>
          </>
        }
      />

      {filters.ingredientId && (
        <section className={styles.ingredientBanner} aria-label="Selected ingredient history">
          <div className={styles.ingredientMeta}>
            <div className={styles.ingredientTitleRow}>
              <span className={styles.ingredientBannerLabel}>Showing history for</span>
              {isLoadingIngredient ? (
                <span className={styles.strong}>Loading ingredient...</span>
              ) : selectedIngredient ? (
                <>
                  <span className={styles.ingredientBannerName}>{selectedIngredient.name}</span>
                  {selectedIngredient.code && (
                    <span className={styles.ingredientCodeBadge}>{selectedIngredient.code}</span>
                  )}
                  {selectedIngredient.isDeleted && (
                    <Tag className={styles.deletedTag} icon={<DeleteOutlined aria-hidden="true" />}>
                      Deleted
                    </Tag>
                  )}
                </>
              ) : (
                <span className={styles.strong}>
                  Ingredient #{filters.ingredientId}
                  {selectedIngredientError ? ' (not found)' : ''}
                </span>
              )}
            </div>
            {selectedIngredient && (
              <span className={styles.muted}>
                Current stock:{' '}
                <strong className={styles.strong}>
                  {formatQuantity(selectedIngredient.quantity, selectedIngredient.unit)}
                </strong>
                {selectedIngredient.categoryName ? ` · ${selectedIngredient.categoryName}` : ''}
              </span>
            )}
          </div>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={handleClearIngredient}
            aria-label="View stock history for all ingredients"
          >
            View all ingredients
          </Button>
        </section>
      )}

      <Card className={styles.card}>
        <div className={styles.toolbar}>
          <Space wrap>
            <DatePicker.RangePicker
              allowEmpty={[true, true]}
              value={[
                filters.from ? dayjs(filters.from) : null,
                filters.to ? dayjs(filters.to) : null,
              ]}
              onChange={handleDateChange}
            />
            {hasFilters && <Button onClick={handleClearFilters}>Clear filters</Button>}
          </Space>
        </div>

        {renderContent()}
      </Card>

      <StockTransactionModal
        open={isModalOpen}
        initialIngredientId={selectedIngredient?.isDeleted ? undefined : filters.ingredientId}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleStockSaved}
      />
    </main>
  );
}
