import { PictureOutlined } from '@ant-design/icons';
import { App, Button, Card } from 'antd';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorState } from '../../../components/common/ErrorState';
import { PageLoader } from '../../../components/common/PageLoader';
import { ROUTES } from '../../../constants/routes';
import { useBreadcrumb } from '../../../hooks/useBreadcrumb';
import { deleteIngredient } from '../../../services/ingredientService';
import { formatDate } from '../../../utils/formatDate';
import { getImageUrl } from '../../../utils/imageUrl';
import { CategoryFormModal } from '../components/CategoryFormModal';
import { CategoryIngredientsTable } from '../components/CategoryIngredientsTable';
import { useCategoryDetail } from '../hooks/useCategoryDetail';
import { useDeleteCategory } from '../hooks/useDeleteCategory';
import styles from './CategoryDetailPage.module.css';

export function CategoryDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { message, modal } = App.useApp();
  const { category, isLoading, error, refetch } = useCategoryDetail(id);
  // Show the category code and name as the last breadcrumb level (Home / Categories / COF-001 · Coffee)
  const breadcrumbLabel =
    category && !category.is_deleted
      ? category.code
        ? `${category.code} · ${category.name}`
        : category.name
      : null;
  useBreadcrumb(breadcrumbLabel);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // After deleting, go back to the list
  const handleDelete = useDeleteCategory(() => navigate(ROUTES.CATEGORIES));

  const handleFormSuccess = () => {
    setIsFormOpen(false);
    refetch();
  };

  const handleDeleteIngredient = (ingredient) => {
    // Same warning as the Inventory page: deleting clears the stock
    const stockNote = Number(ingredient.quantity) > 0 ? 'Its current stock will be set to 0. ' : '';
    modal.confirm({
      title: `Delete "${ingredient.name}"?`,
      content: `${stockNote}It moves to the Deleted tab in Inventory, where you can restore it.`,
      okText: 'Delete',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await deleteIngredient(ingredient.id);
          message.success(`${ingredient.name} was deleted.`);
          refetch();
        } catch (deleteError) {
          message.error(deleteError.message);
          // Keep the dialog open so the user can try again
          throw deleteError;
        }
      },
    });
  };

  const renderContent = () => {
    if (isLoading && !category) {
      return <PageLoader />;
    }

    // A deleted category is treated as not found, like an unknown id
    if (error?.status === 404 || category?.is_deleted) {
      return (
        <Card className={`${styles.card} ${styles.notFound}`}>This category no longer exists.</Card>
      );
    }

    if (error) {
      return <ErrorState title="Failed to load category" error={error} onRetry={refetch} />;
    }

    const count = category.ingredient_count ?? 0;
    const countText = `${count} ${count === 1 ? 'item' : 'items'}`;

    return (
      <>
        <Card className={styles.card}>
          <section className={styles.summary} aria-label="Category details">
            <span className={styles.thumbnail} aria-hidden="true">
              {category.image ? (
                <img src={getImageUrl(category.image)} alt="" />
              ) : (
                <PictureOutlined />
              )}
            </span>

            <div className={styles.info}>
              <div className={styles.titleGroup}>
                <span className={styles.code}>{category.code}</span>
                <h1 className={styles.name}>{category.name}</h1>
              </div>
              <p className={styles.description}>{category.description || 'No description yet.'}</p>
              <dl className={styles.facts}>
                <div className={styles.fact}>
                  <dt className={styles.factLabel}>Ingredients in use</dt>
                  <dd className={styles.factValue}>{countText}</dd>
                </div>
                <div className={styles.fact}>
                  <dt className={styles.factLabel}>Created</dt>
                  <dd className={styles.factValue}>{formatDate(category.created_at)}</dd>
                </div>
              </dl>
            </div>

            <div className={styles.actions}>
              <Button className={styles.editButton} onClick={() => setIsFormOpen(true)}>
                Edit
              </Button>
              <Button className={styles.deleteButton} onClick={() => handleDelete(category)}>
                Delete
              </Button>
            </div>
          </section>
        </Card>

        <Card className={`${styles.card} ${styles.sectionCard}`}>
          <h2 className={styles.sectionTitle}>Ingredients in this category</h2>
          <CategoryIngredientsTable
            ingredients={category.ingredients ?? []}
            onDelete={handleDeleteIngredient}
          />
        </Card>
      </>
    );
  };

  return (
    <div className={styles.page}>
      <Link to={ROUTES.CATEGORIES} className={styles.backLink}>
        ← Back to categories
      </Link>

      {renderContent()}

      {category && (
        <CategoryFormModal
          isOpen={isFormOpen}
          category={category}
          onClose={() => setIsFormOpen(false)}
          onSuccess={handleFormSuccess}
        />
      )}
    </div>
  );
}
