import { PlusOutlined } from '@ant-design/icons';
import { Button, Card, Space, Tabs } from 'antd';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { ExportButton } from '../../../components/common/ExportButton';
import { PageLoader } from '../../../components/common/PageLoader';
import { PageHeader } from '../../../components/layout/PageHeader';
import { CategoryTable } from '../components/CategoryTable';
import { DeletedCategoryTable } from '../components/DeletedCategoryTable';
import { useCategories } from '../hooks/useCategories';
import { useCategoryExport } from '../hooks/useCategoryExport';
import { useDeleteCategory } from '../hooks/useDeleteCategory';
import { useRestoreCategory } from '../hooks/useRestoreCategory';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';
import { getCategories } from '../../../services/categoryService';
import { CategoryFormModal } from '../components/CategoryFormModal';
import styles from './CategoriesPage.module.css';

//The list is paged by the API, so ask where the restored category sits now
async function findActivePage(id, limit) {
  try {
    const result = await getCategories({ page: 1, limit: 100 });
    const index = result.data.findIndex((category) => category.id === id);
    return index < 0 ? 1 : Math.floor(index / limit) + 1;
  } catch {
    // The restore already worked; just open the first page
    return 1;
  }
}

export function CategoriesPage() {
  const navigate = useNavigate();
  const { categories, meta, isLoading, error, handlePageChange, refetch } = useCategories();

  const deleted = useCategories({ isDeleted: true }); //  data for the Deleted tab
  const [tab, setTab] = useState('active'); //  'active' or 'deleted'
  const { isExporting, startExport } = useCategoryExport();
  const [highlightId, setHighlightId] = useState(null); //id of the row to highlight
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
  const handleRestore = useRestoreCategory(async (category) => {
    const isLastOnPage = deleted.categories.length === 1 && deleted.meta.page > 1;
    if (isLastOnPage) {
      deleted.handlePageChange(deleted.meta.page - 1, deleted.meta.limit);
    } else {
      deleted.refetch();
    }
    const page = await findActivePage(category.id, meta.limit);
    setTab('active');
    handlePageChange(page, meta.limit);
    refetch();
    setHighlightId(category.id);
  });

  // The highlight fades after 3 seconds, like the mockup
  useEffect(() => {
    if (!highlightId) return undefined;
    const timer = setTimeout(() => setHighlightId(null), 3000);
    return () => clearTimeout(timer);
  }, [highlightId]);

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
        highlightId={highlightId}
      />
    );
  };

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <PageHeader
        title="Categories"
        description="Group ingredients so they are easier to filter and report on."
        actions={
          <>
            <ExportButton
              className={styles.headerButton}
              isExporting={isExporting}
              onExport={() => startExport({ isDeleted: tab === 'deleted' })}
            />
            <Button
              type="primary"
              className={styles.headerButton}
              icon={<PlusOutlined />}
              onClick={handleAdd}
            >
              Add Category
            </Button>
          </>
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
