import { PictureOutlined } from '@ant-design/icons';
import { App, Avatar, Button, Card, Empty, Space, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorState } from '../../../components/common/ErrorState';
import { PageLoader } from '../../../components/common/PageLoader';
import { ROUTES } from '../../../constants/routes';
import { deleteIngredient } from '../../../services/ingredientService';
import { formatDate } from '../../../utils/formatDate';
import { CategoryFormModal } from '../components/CategoryFormModal';
import { CategoryIngredientsTable } from '../components/CategoryIngredientsTable';
import { useCategoryDetail } from '../hooks/useCategoryDetail';
import { useDeleteCategory } from '../hooks/useDeleteCategory';

export function CategoryDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { message, modal } = App.useApp();
  const { category, isLoading, error, refetch } = useCategoryDetail(id);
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
        <Card>
          <Empty description="This category no longer exists." />
        </Card>
      );
    }

    if (error) {
      return <ErrorState title="Failed to load category" error={error} onRetry={refetch} />;
    }

    const count = category.ingredient_count ?? 0;
    const countText = `${count} ${count === 1 ? 'item' : 'items'}`;

    return (
      <>
        <Card>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
            <Avatar
              shape="square"
              size={160}
              icon={<PictureOutlined />}
              style={{ backgroundColor: 'var(--color-cream)', color: 'var(--color-primary)' }}
            />
            <Space orientation="vertical" size={8} style={{ flex: '1 1 320px', minWidth: 0 }}>
              <Typography.Text type="secondary">{category.code}</Typography.Text>
              <Typography.Title level={3} style={{ margin: 0 }}>
                {category.name}
              </Typography.Title>
              <Typography.Paragraph type="secondary" style={{ margin: 0 }}>
                {category.description || 'No description yet.'}
              </Typography.Paragraph>
              <Space size={40} wrap>
                <Space orientation="vertical" size={2}>
                  <Typography.Text type="secondary">Ingredients in use</Typography.Text>
                  <Typography.Text strong>{countText}</Typography.Text>
                </Space>
                <Space orientation="vertical" size={2}>
                  <Typography.Text type="secondary">Created</Typography.Text>
                  <Typography.Text strong>{formatDate(category.created_at)}</Typography.Text>
                </Space>
              </Space>
            </Space>
            <Space>
              <Button onClick={() => setIsFormOpen(true)}>Edit</Button>
              <Button danger onClick={() => handleDelete(category)}>
                Delete
              </Button>
            </Space>
          </div>
        </Card>

        <Card title="Ingredients in this category">
          <CategoryIngredientsTable
            ingredients={category.ingredients ?? []}
            onDelete={handleDeleteIngredient}
          />
        </Card>
      </>
    );
  };

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <Link to={ROUTES.CATEGORIES}>← Back to categories</Link>

      {renderContent()}

      {category && (
        <CategoryFormModal
          isOpen={isFormOpen}
          category={category}
          onClose={() => setIsFormOpen(false)}
          onSuccess={handleFormSuccess}
        />
      )}
    </Space>
  );
}
