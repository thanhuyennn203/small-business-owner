import { PlusOutlined } from '@ant-design/icons';
import { App, Button, Card, Col, Row, Space } from 'antd';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { PageLoader } from '../../../components/common/PageLoader';
import { PageHeader } from '../../../components/layout/PageHeader';
import { CategoryTable } from '../components/CategoryTable';
import { DeleteGuideCard } from '../components/DeleteGuideCard';
import { useCategories } from '../hooks/useCategories';
import { deleteCategory } from '../../../services/categoryService';
import { useState } from 'react';
import { CategoryFormModal } from '../components/CategoryFormModal';

export function CategoriesPage() {
  const { message, modal } = App.useApp();
  const { categories, meta, isLoading, error, handlePageChange, refetch } = useCategories();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  const handleAdd = () => {
    setEditingCategory(null);
    setIsFormOpen(true);
  };
  const handleEdit = (category) => {
    setEditingCategory(category);
    setIsFormOpen(true);
  };
  const handleCloseForm = () => setIsFormOpen(false);
  const handleFormSuccess = () => {
    handleCloseForm();
    refetch();
  };

  //Delete
  const handleDelete = (category) => {
    modal.confirm({
      title: `Delete "${category.name}"?`,
      content: 'This cannot be undone.',
      okText: 'Delete',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await deleteCategory(category.id);
          message.success('Category deleted');
          const isLastOnPage = categories.length === 1 && meta.page > 1;
          if (isLastOnPage) {
            handlePageChange(meta.page - 1, meta.limit);
          } else {
            refetch();
          }
        } catch (deleteError) {
          message.error(deleteError.message);
        }
      },
    });
  };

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
          onAction={handleAdd}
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
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    );
  };

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <PageHeader
        title="Categories"
        description="Group ingredients so they are easier to filter and report on."
        actions={
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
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

      <CategoryFormModal
        isOpen={isFormOpen}
        category={editingCategory}
        onClose={handleCloseForm}
        onSuccess={handleFormSuccess}
      />
    </Space>
  );
}
