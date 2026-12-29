import { useExportDownload } from '../../../hooks/useExportDownload';
import { exportStockTransactions } from '../../../services/exportService';

/** startExport({ ingredientId, type, reason, from, to, sort, order }) */
export function useStockTransactionExport() {
  return useExportDownload(exportStockTransactions);
}
