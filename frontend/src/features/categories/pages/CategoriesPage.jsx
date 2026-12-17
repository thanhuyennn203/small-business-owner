import { ReloadOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Space, Tag } from 'antd';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { PageLoader } from '../../../components/common/PageLoader';
import { PageHeader } from '../../../components/layout/PageHeader';
import { CategoryTable } from '../components/CategoryTable';
import { useCategories } from '../hooks/useCategories';

const IS_MOCK_MODE = import.meta.env.VITE_USE_MOCK === 'true';

export function CategoriesPage() {
  const { categories, meta, isLoading, error, handlePageChange, refetch } = useCategories();

  const renderContent = () => {
    if (error) {
      return <ErrorState title="Failed to load categories" error={error} onRetry={refetch} />;
    }

    if (isLoading && categories.length === 0) {
      return <PageLoader />;
    }

    if (!isLoading && meta.total === 0) {
      return (
        <EmptyState description="No categories found" actionText="Reload" onAction={refetch} />
      );
    }

    return (
      <CategoryTable
        categories={categories}
        meta={meta}
        isLoading={isLoading}
        onPageChange={handlePageChange}
      />
    );
  };

  return (
    <div style={{ maxWidth: 1040, margin: '0 auto' }}>
      <Space orientation="vertical" size="large" style={{ width: '100%' }}>
        <PageHeader
          title="Categories"
          description="Manage ingredient categories — Sample GET /api/categories implementation"
          actions={
            <>
              <Tag color={IS_MOCK_MODE ? 'gold' : 'green'}>
                {IS_MOCK_MODE ? 'Mock Mode' : 'Live API Mode'}
              </Tag>
              <Button
                type="primary"
                icon={<ReloadOutlined />}
                onClick={refetch}
                loading={isLoading}
              >
                Refresh
              </Button>
            </>
          }
        />

        {IS_MOCK_MODE && (
          <Alert
            type="info"
            showIcon
            title="Currently displaying mock categories matching dbdiagram.io"
            description="Set VITE_USE_MOCK=false in frontend/.env to connect directly to GET /api/categories on the Express backend."
          />
        )}

        <Card>{renderContent()}</Card>
      </Space>
    </div>
  );
}
