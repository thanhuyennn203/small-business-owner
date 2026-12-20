import { ReloadOutlined } from '@ant-design/icons';
import { Button, Card, DatePicker, Space, Tag } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ErrorState } from '../../../components/common/ErrorState';
import { PageHeader } from '../../../components/layout/PageHeader';
import { StockTransactionModal } from '../components/StockTransactionModal';
import { TransactionTable } from '../components/TransactionTable';
import { useStockIngredients } from '../hooks/useStockIngredients';
import { useStockTransactions } from '../hooks/useStockTransactions';

const IS_MOCK_MODE = import.meta.env.VITE_USE_MOCK === 'true';
const DATE_FORMAT = 'YYYY-MM-DD';
const FILTER_KEYS = ['ingredientId', 'type', 'reason', 'from', 'to', 'sort', 'order'];

/**
 * Filters live in the URL, e.g. /history?ingredientId=3&type=OUT&from=2026-12-01,
 * so Inventory can link to one ingredient's history.
 */
export function StockHistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const filters = Object.fromEntries(
    FILTER_KEYS.map((key) => [key, searchParams.get(key) || undefined])
  );
  filters.ingredientId = Number(filters.ingredientId) || undefined;
  const hasFilters = FILTER_KEYS.some((key) => searchParams.get(key));

  const { transactions, meta, isLoading, error, handlePageChange, refetch } =
    useStockTransactions(filters);
  const { ingredients, refetch: refetchIngredients } = useStockIngredients();

  const handleFiltersChange = (nextFilters) => {
    const params = Object.fromEntries(
      Object.entries(nextFilters)
        .filter(([, value]) => value !== undefined && value !== null && value !== '')
        .map(([key, value]) => [key, String(value)])
    );
    setSearchParams(params);
  };

  const handleDateChange = (range) =>
    handleFiltersChange({
      ...filters,
      from: range?.[0]?.format(DATE_FORMAT),
      to: range?.[1]?.format(DATE_FORMAT),
    });

  const handleStockSaved = () => {
    refetch();
    refetchIngredients();
  };

  return (
    <div style={{ maxWidth: 1240, margin: '0 auto' }}>
      <Space orientation="vertical" size="large" style={{ width: '100%' }}>
        <PageHeader
          title="Stock History"
          description="Every stock IN, OUT and count, who recorded it and when."
          actions={
            <>
              {IS_MOCK_MODE && <Tag color="gold">Mock Mode</Tag>}
              <Button icon={<ReloadOutlined />} onClick={refetch} loading={isLoading}>
                Refresh
              </Button>
              <Button type="primary" onClick={() => setIsModalOpen(true)}>
                Update stock
              </Button>
            </>
          }
        />

        <Card>
          <Space wrap style={{ marginBottom: 16 }}>
            <DatePicker.RangePicker
              allowEmpty={[true, true]}
              value={[
                filters.from ? dayjs(filters.from) : null,
                filters.to ? dayjs(filters.to) : null,
              ]}
              onChange={handleDateChange}
            />
            {hasFilters && <Button onClick={() => setSearchParams({})}>Clear filters</Button>}
          </Space>

          {error ? (
            <ErrorState title="Failed to load stock history" error={error} onRetry={refetch} />
          ) : (
            <TransactionTable
              transactions={transactions}
              meta={meta}
              isLoading={isLoading}
              ingredients={ingredients}
              filters={filters}
              onFiltersChange={handleFiltersChange}
              onPageChange={handlePageChange}
            />
          )}
        </Card>
      </Space>

      <StockTransactionModal
        open={isModalOpen}
        initialIngredientId={filters.ingredientId}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleStockSaved}
      />
    </div>
  );
}
