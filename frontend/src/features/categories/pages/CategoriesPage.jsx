import { PlusOutlined } from '@ant-design/icons';
import { App, Button, Card, Space } from 'antd';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { PageLoader } from '../../../components/common/PageLoader';
import { PageHeader } from '../../../components/layout/PageHeader';
import { CategoryTable } from '../components/CategoryTable';
import { useCategories } from '../hooks/useCategories';
import { deleteCategory } from '../../../services/categoryService';
import { useState } from 'react';
import { CategoryFormModal } from '../components/CategoryFormModal';

function pluralize(count) {
  return `${count} ${count === 1 ? 'ingredient' : 'ingredients'}`;
}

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
      content:
        category.ingredient_count > 0
          ? `This will also delete its ${pluralize(category.ingredient_count)} and clear their stock.`
          : 'This category has no ingredients.',
      okText: 'Delete',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          const result = await deleteCategory(category.id);
          const deletedCount = result?.data?.deleted_ingredients ?? 0;
          message.success(
            deletedCount > 0
              ? `${category.name} and ${pluralize(deletedCount)} were deleted.`
              : `${category.name} was deleted.`
          );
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

  // Temporary: replaced when the detail page is ready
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

      <Card>{renderContent()}</Card>

      <CategoryFormModal
        isOpen={isFormOpen}
        category={editingCategory}
        onClose={handleCloseForm}
        onSuccess={handleFormSuccess}
      />
    </Space>
  );
}
