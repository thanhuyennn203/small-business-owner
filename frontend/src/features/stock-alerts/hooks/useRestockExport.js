import { useExportDownload } from '../../../hooks/useExportDownload';
import { exportRestock } from '../../../services/exportService';

/** startExport() exports the whole restock list, not only the loaded items. */
export function useRestockExport() {
  return useExportDownload(exportRestock);
}
