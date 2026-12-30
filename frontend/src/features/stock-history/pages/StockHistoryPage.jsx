import {
  ArrowLeftOutlined,
  ClearOutlined,
  DeleteOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons';
import { Button, Card, Tag } from 'antd';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { ExportButton } from '../../../components/common/ExportButton';
import { PageLoader } from '../../../components/common/PageLoader';
import { PageHeader } from '../../../components/layout/PageHeader';
import { getReasonLabel, HISTORY_SORT, SORT_ORDER } from '../../../constants/stockTransaction';
import { formatQuantity } from '../../../utils/formatNumber';
import { validateDateRange } from '../../../utils/stockHistoryFilters';
import styles from '../components/StockHistory.module.css';
import { StockTransactionModal } from '../components/StockTransactionModal';
import { TransactionTable } from '../components/TransactionTable';
import { useStockIngredientDetail } from '../hooks/useStockIngredientDetail';
import { useStockIngredients } from '../hooks/useStockIngredients';
import { useStockTransactionExport } from '../hooks/useStockTransactionExport';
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

function getSortBadgeLabel(sort, order) {
  if (sort === HISTORY_SORT.INGREDIENT_NAME) {
    return order === SORT_ORDER.DESC ? 'Name Z → A' : 'Name A → Z';
  }
  if (sort === HISTORY_SORT.CREATED_AT && order === SORT_ORDER.ASC) {
    return 'Oldest first';
  }
  return null;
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
  const { isExporting, startExport } = useStockTransactionExport();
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

  const activeIngredientLabel =
    selectedIngredient?.name ||
    ingredients.find((item) => item.id === numericIngredientId)?.name ||
    (numericIngredientId ? `Ingredient #${numericIngredientId}` : null);
  const sortBadgeLabel = getSortBadgeLabel(filters.sort, filters.order);

  const activeChips = [];
  if (numericIngredientId && activeIngredientLabel) {
    activeChips.push({
      key: 'ingredientId',
      label: `Ingredient: ${activeIngredientLabel}`,
      onRemove: handleClearIngredient,
    });
  }
  if (filters.type) {
    activeChips.push({
      key: 'type',
      label: `Type: ${filters.type}`,
      onRemove: () => handleFiltersChange({ ...filters, type: undefined }),
    });
  }
  if (filters.reason) {
    activeChips.push({
      key: 'reason',
      label: `Reason: ${getReasonLabel(filters.reason)}`,
      onRemove: () => handleFiltersChange({ ...filters, reason: undefined }),
    });
  }
  if (filters.from || filters.to) {
    const dateLabel =
      filters.from && filters.to
        ? `${filters.from} → ${filters.to}`
        : filters.from
          ? `From ${filters.from}`
          : `To ${filters.to}`;
    activeChips.push({
      key: 'date',
      label: `Date: ${dateLabel}`,
      onRemove: () => handleFiltersChange({ ...filters, from: undefined, to: undefined }),
    });
  }
  if (sortBadgeLabel) {
    activeChips.push({
      key: 'sort',
      label: `Sort: ${sortBadgeLabel}`,
      onRemove: () => handleFiltersChange({ ...filters, sort: undefined, order: undefined }),
    });
  }

  const renderContent = () => {
    if (error && !dateRangeError) {
      return <ErrorState title="Failed to load stock history" error={error} onRetry={refetch} />;
    }
    if (isLoading && transactions.length === 0 && !hasFilters && !dateRangeError) {
      return <PageLoader />;
    }
    if (!isLoading && meta.total === 0 && !hasFilters && !dateRangeError) {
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
        selectedIngredient={selectedIngredient}
        isLoadingIngredient={isLoadingIngredient}
        filters={filters}
        hasFilters={hasFilters}
        dateRangeError={dateRangeError}
        onFiltersChange={handleFiltersChange}
        onClearFilters={handleClearFilters}
        onRefresh={refetch}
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
            <ExportButton
              isExporting={isExporting}
              disabled={Boolean(dateRangeError)}
              onExport={() => startExport(filters)}
            />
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
        {(hasFilters || dateRangeError) && (
          <section
            className={styles.activeFiltersSection}
            aria-label="Active stock history filters"
          >
            <div className={styles.activeFiltersRow}>
              {activeChips.map((chip) => (
                <Tag
                  key={chip.key}
                  closable
                  onClose={(event) => {
                    event.preventDefault();
                    chip.onRemove();
                  }}
                  className={styles.activeFilterTag}
                >
                  {chip.label}
                </Tag>
              ))}
              <Button size="small" icon={<ClearOutlined />} onClick={handleClearFilters}>
                Clear filters
              </Button>
            </div>

            {dateRangeError && (
              <div className={styles.filterError} role="alert">
                <ExclamationCircleOutlined aria-hidden="true" />
                <span>{dateRangeError}</span>
              </div>
            )}
          </section>
        )}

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
