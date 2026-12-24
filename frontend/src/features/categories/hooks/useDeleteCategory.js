import { App } from 'antd';
import { useCallback } from 'react';
import { deleteCategory } from '../../../services/categoryService';

function pluralize(count) {
  return `${count} ${count === 1 ? 'ingredient' : 'ingredients'}`;
}

// Shared by the list and the detail page: same confirm dialog, same messages
export function useDeleteCategory(onDeleted) {
  const { message, modal } = App.useApp();

  return useCallback(
    (category) => {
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
            onDeleted(category);
          } catch (deleteError) {
            message.error(deleteError.message);
            // Keep the dialog open so the user can try again
            throw deleteError;
          }
        },
      });
    },
    [message, modal, onDeleted]
  );
}
