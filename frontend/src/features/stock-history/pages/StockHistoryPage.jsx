import { ReloadOutlined } from '@ant-design/icons';
import { Button, Card, Space, Tag } from 'antd';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ErrorState } from '../../../components/common/ErrorState';
import { PageHeader } from '../../../components/layout/PageHeader';
import { StockTransactionModal } from '../components/StockTransactionModal';
import { TransactionTable } from '../components/TransactionTable';
import { useStockIngredients } from '../hooks/useStockIngredients';
import { useStockTransactions } from '../hooks/useStockTransactions';

const IS_MOCK_MODE = import.meta.env.VITE_USE_MOCK === 'true';

/** Supports /history?ingredientId=3&type=OUT so Inventory can link to one ingredient's history. */
export function StockHistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const filters = {
    type: searchParams.get('type') || undefined,
    ingredientId: Number(searchParams.get('ingredientId')) || undefined,
  };

  const { transactions, meta, isLoading, error, handlePageChange, refetch } =
    useStockTransactions(filters);
  const { ingredients, refetch: refetchIngredients } = useStockIngredients();

  const handleFiltersChange = (nextFilters) => {
    const params = {};
    if (nextFilters.type) params.type = nextFilters.type;
    if (nextFilters.ingredientId) params.ingredientId = String(nextFilters.ingredientId);
    setSearchParams(params);
  };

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
