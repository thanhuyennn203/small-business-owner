import { ArrowLeftOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import { Button, Card, Tag } from 'antd';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { PageLoader } from '../../../components/common/PageLoader';
import { PageHeader } from '../../../components/layout/PageHeader';
import { formatQuantity } from '../../../utils/formatNumber';
import { validateDateRange } from '../../../utils/stockHistoryFilters';
import styles from '../components/StockHistory.module.css';
import { StockHistoryFilters } from '../components/StockHistoryFilters';
import { StockTransactionModal } from '../components/StockTransactionModal';
import { TransactionTable } from '../components/TransactionTable';
import { useStockIngredientDetail } from '../hooks/useStockIngredientDetail';
import { useStockIngredients } from '../hooks/useStockIngredients';
import { useStockTransactions } from '../hooks/useStockTransactions';

const IS_MOCK_MODE = import.meta.env.VITE_USE_MOCK === 'true';
const FILTER_KEYS = ['ingredientId', 'type', 'reason', 'from', 'to', 'sort', 'order'];
const POSITIVE_INT_REGEX = /^\d+$/;

function parseIngredientId(rawValue) {
  if (!rawValue) return undefined;
  if (POSITIVE_INT_REGEX.test(rawValue) && Number(rawValue) >= 1) {
    return Number(rawValue);
  }
  return rawValue;
}

/**
 * Filters and sort live in the URL, e.g. /history?ingredientId=3&type=OUT&from=2026-12-01,
 * so reloads, browser back/forward, and links from Inventory stay in sync.
 */
export function StockHistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [detailRefreshTick, setDetailRefreshTick] = useState(0);

  const filters = Object.fromEntries(
    FILTER_KEYS.map((key) => [key, searchParams.get(key) || undefined])
  );
  filters.ingredientId = parseIngredientId(filters.ingredientId);
  const numericIngredientId =
    typeof filters.ingredientId === 'number' ? filters.ingredientId : undefined;
  const hasFilters = FILTER_KEYS.some((key) => searchParams.get(key));
  const dateRangeError = validateDateRange(filters.from, filters.to);

  const { transactions, meta, isLoading, error, handlePageChange, refetch } = useStockTransactions(
    filters,
    { isEnabled: !dateRangeError }
  );
  const { ingredients, refetch: refetchIngredients } = useStockIngredients();
  const {
    ingredient: selectedIngredient,
    isLoading: isLoadingIngredient,
    error: selectedIngredientError,
  } = useStockIngredientDetail(numericIngredientId, detailRefreshTick);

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

  const handleStockSaved = () => {
    if (!dateRangeError) refetch();
    refetchIngredients();
    if (numericIngredientId) {
      setDetailRefreshTick((current) => current + 1);
    }
  };

  const renderContent = () => {
    if (dateRangeError) {
      return (
        <EmptyState
          description="Fix the date range to see stock history."
          actionText="Clear filters"
          onAction={handleClearFilters}
        />
      );
    }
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
              disabled={Boolean(dateRangeError)}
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

      {numericIngredientId && (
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
                  Ingredient #{numericIngredientId}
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
        <StockHistoryFilters
          ingredients={ingredients}
          selectedIngredient={selectedIngredient}
          isLoadingIngredient={isLoadingIngredient}
          filters={filters}
          hasFilters={hasFilters}
          dateRangeError={dateRangeError}
          onFiltersChange={handleFiltersChange}
          onClearFilters={handleClearFilters}
        />

        {renderContent()}
      </Card>

      <StockTransactionModal
        open={isModalOpen}
        initialIngredientId={selectedIngredient?.isDeleted ? undefined : numericIngredientId}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleStockSaved}
      />
    </main>
  );
}
