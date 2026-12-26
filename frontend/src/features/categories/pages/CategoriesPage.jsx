import { PlusOutlined } from '@ant-design/icons';
import { Button, Card, Space, Tabs } from 'antd';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { PageLoader } from '../../../components/common/PageLoader';
import { PageHeader } from '../../../components/layout/PageHeader';
import { CategoryTable } from '../components/CategoryTable';
import { DeletedCategoryTable } from '../components/DeletedCategoryTable';
import { useCategories } from '../hooks/useCategories';
import { useDeleteCategory } from '../hooks/useDeleteCategory';
import { useRestoreCategory } from '../hooks/useRestoreCategory';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';
import { CategoryFormModal } from '../components/CategoryFormModal';
import styles from './CategoriesPage.module.css';

export function CategoriesPage() {
  const navigate = useNavigate();
  const { categories, meta, isLoading, error, handlePageChange, refetch } = useCategories();

  const deleted = useCategories({ isDeleted: true }); //  data for the Deleted tab
  const [tab, setTab] = useState('active'); //  'active' or 'deleted'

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
    deleted.refetch();
  });

  // After a restore: reload both tabs (step 4 will also jump to its row)
  const handleRestore = useRestoreCategory(() => {
    const isLastOnPage = deleted.categories.length === 1 && deleted.meta.page > 1;
    if (isLastOnPage) {
      deleted.handlePageChange(deleted.meta.page - 1, deleted.meta.limit);
    } else {
      deleted.refetch();
    }
    refetch();
  });

  // Temporary: replaced when the detail page is ready
  const handleView = (category) => navigate(`${ROUTES.CATEGORIES}/${category.id}`);

  const renderDeleted = () => {
    if (deleted.error) {
      return (
        <ErrorState
          title="Failed to load deleted categories"
          error={deleted.error}
          onRetry={deleted.refetch}
        />
      );
    }

    if (deleted.isLoading && deleted.categories.length === 0) {
      return <PageLoader />;
    }

    if (!deleted.isLoading && deleted.meta.total === 0) {
      return <div className={styles.emptyDeleted}>No deleted categories.</div>;
    }

    return (
      <DeletedCategoryTable
        categories={deleted.categories}
        meta={deleted.meta}
        isLoading={deleted.isLoading}
        onPageChange={deleted.handlePageChange}
        onRestore={handleRestore}
      />
    );
  };

  const renderContent = () => {
    if (tab === 'deleted') {
      return renderDeleted();
    }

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

      <Card className={styles.card}>
        <Tabs
          className={styles.tabs}
          activeKey={tab}
          onChange={setTab}
          items={[
            { key: 'active', label: 'Active' },
            { key: 'deleted', label: 'Deleted' },
          ]}
        />
        <div className={styles.cardContent}>{renderContent()}</div>
      </Card>

      <CategoryFormModal
        isOpen={isFormOpen}
        category={editingCategory}
        onClose={handleCloseForm}
        onSuccess={handleFormSuccess}
      />
    </Space>
  );
}
