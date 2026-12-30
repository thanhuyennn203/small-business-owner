import { useExportDownload } from '../../../hooks/useExportDownload';
import { exportCategories } from '../../../services/exportService';

/** startExport({ isDeleted }) */
export function useCategoryExport() {
  return useExportDownload(exportCategories);
}
