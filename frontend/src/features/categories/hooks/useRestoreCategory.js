import { App } from 'antd';
import { useCallback } from 'react';
import { restoreCategory } from '../../../services/categoryService';

// Same flow as useDeleteCategory: confirm, call the API, show the result
export function useRestoreCategory(onRestored) {
  const { message, modal } = App.useApp();

  return useCallback(
    (category) => {
      modal.confirm({
        title: `Restore "${category.name}"?`,
        content:
          'Only the category is restored. Its ingredients stay deleted; you can restore them from Inventory.',
        okText: 'Restore',
        onOk: async () => {
          try {
            await restoreCategory(category.id);
            message.success(`${category.name} was restored.`);
            onRestored(category);
          } catch (restoreError) {
            message.error(restoreError.message);
            // Keep the dialog open so the user can try again
            throw restoreError;
          }
        },
      });
    },
    [message, modal, onRestored]
  );
}
