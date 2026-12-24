import { PlusOutlined } from '@ant-design/icons';
import { Button, Card, Space } from 'antd';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { PageLoader } from '../../../components/common/PageLoader';
import { PageHeader } from '../../../components/layout/PageHeader';
import { CategoryTable } from '../components/CategoryTable';
import { useCategories } from '../hooks/useCategories';
import { useDeleteCategory } from '../hooks/useDeleteCategory';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';
import { CategoryFormModal } from '../components/CategoryFormModal';
import styles from './CategoriesPage.module.css';

export function CategoriesPage() {
  const navigate = useNavigate();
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
  const handleDelete = useDeleteCategory(() => {
    const isLastOnPage = categories.length === 1 && meta.page > 1;
    if (isLastOnPage) {
      handlePageChange(meta.page - 1, meta.limit);
    } else {
      refetch();
    }
  });
  // Temporary: replaced when the detail page is ready
  const handleView = (category) => navigate(`${ROUTES.CATEGORIES}/${category.id}`);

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
        onView={handleView}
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
          <Button
            type="primary"
            className={styles.addButton}
            icon={<PlusOutlined />}
            onClick={handleAdd}
          >
            Add Category
          </Button>
        }
      />

      <Card className={styles.card}>{renderContent()}</Card>

      <CategoryFormModal
        isOpen={isFormOpen}
        category={editingCategory}
        onClose={handleCloseForm}
        onSuccess={handleFormSuccess}
      />
    </Space>
  );
}
