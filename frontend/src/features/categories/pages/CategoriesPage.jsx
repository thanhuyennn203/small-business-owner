import { PlusOutlined } from '@ant-design/icons';
import { App, Button, Card, Col, Row, Space } from 'antd';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { PageLoader } from '../../../components/common/PageLoader';
import { PageHeader } from '../../../components/layout/PageHeader';
import { CategoryTable } from '../components/CategoryTable';
import { DeleteGuideCard } from '../components/DeleteGuideCard';
import { useCategories } from '../hooks/useCategories';

export function CategoriesPage() {
  const { message } = App.useApp();
  const { categories, meta, isLoading, error, handlePageChange, refetch } = useCategories();

  // Temporary: replaced when the form, delete dialog and detail page are ready
  const handleComingSoon = () => message.info('This feature is coming soon');

  const renderContent = () => {
    if (error) {
      return <ErrorState title="Failed to load categories" error={error} onRetry={refetch} />;
    }

    if (isLoading && categories.length === 0) {
      return <PageLoader />;
    }

    if (!isLoading && meta.total === 0) {
      return (
        <EmptyState
          description="No categories found"
          actionText="Add Category"
          onAction={handleComingSoon}
        />
      );
    }

    return (
      <CategoryTable
        categories={categories}
        meta={meta}
        isLoading={isLoading}
        onPageChange={handlePageChange}
        onView={handleComingSoon}
        onEdit={handleComingSoon}
        onDelete={handleComingSoon}
      />
    );
  };

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <PageHeader
        title="Categories"
        description="Group ingredients so they are easier to filter and report on."
        actions={
          <Button type="primary" icon={<PlusOutlined />} onClick={handleComingSoon}>
            Add Category
          </Button>
        }
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={17}>
          <Card>{renderContent()}</Card>
        </Col>
        <Col xs={24} xl={7}>
          <DeleteGuideCard />
        </Col>
      </Row>
    </Space>
  );
}