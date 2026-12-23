import { Alert, Button, ConfigProvider, Spin, Typography } from 'antd';
import { useCategoryDetail } from '../hooks/useCategoryDetail';
import { CategoryIngredientsTable } from './CategoryIngredientsTable';

const PREVIEW_SIZE = 5;

// // The mockup shows this small table as a white card with a plain header, unlike the main tables
const previewTheme = {
  token: {
    colorText: 'var(--color-text-default)',
    fontWeightStrong: 500,
  },
  components: {
    Table: {
      headerBg: 'var(--color-bg-card)',
      headerColor: 'var(--color-text-secondary)',
      headerSplitColor: 'transparent',
      borderColor: 'var(--color-row-divider)',
    },
  },
};
const cardStyle = {
  marginLeft: 28,
  background: 'var(--color-bg-card)',
  border: '1px solid var(--color-border)',
  borderRadius: 10,
  overflow: 'hidden',
};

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
    <ConfigProvider theme={previewTheme}>
      <div style={cardStyle}>
        <CategoryIngredientsTable ingredients={ingredients.slice(0, PREVIEW_SIZE)} />
        {hasMore && (
          <Button type="link" block onClick={onViewAll}>
            {`View all ${ingredients.length} ingredients →`}
          </Button>
        )}
      </div>
    </ConfigProvider>
  );
}
