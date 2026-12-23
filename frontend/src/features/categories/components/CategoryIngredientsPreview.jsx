import { Alert, Button, Spin, Typography } from 'antd';
import { useCategoryDetail } from '../hooks/useCategoryDetail';
import { CategoryIngredientsTable } from './CategoryIngredientsTable';

const PREVIEW_SIZE = 5;

// Opened under a row of the category list: the first 5 ingredients, then a link to the detail page
export function CategoryIngredientsPreview({ category, onViewAll }) {
  const { category: detail, isLoading, error } = useCategoryDetail(category.id);

  if (isLoading && !detail) {
    return <Spin size="small" />;
  }

  if (error) {
    return (
      <Alert type="error" showIcon title="Failed to load ingredients" description={error.message} />
    );
  }

  const ingredients = detail.ingredients ?? [];
  const hasMore = ingredients.length > PREVIEW_SIZE;

  if (ingredients.length === 0) {
    return <Typography.Text type="secondary">No ingredients in this category yet.</Typography.Text>;
  }

  return (
    <>
      <CategoryIngredientsTable ingredients={ingredients.slice(0, PREVIEW_SIZE)} />
      {hasMore && (
        <Button type="link" block onClick={onViewAll}>
          {`View all ${ingredients.length} ingredients →`}
        </Button>
      )}
    </>
  );
}
