import { useExportDownload } from '../../../hooks/useExportDownload';
import { exportIngredients } from '../../../services/exportService';

/** startExport({ isDeleted, search, categoryId, status }) */
export function useIngredientExport() {
  return useExportDownload(exportIngredients);
}
