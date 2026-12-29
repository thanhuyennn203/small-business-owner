/**
 * Excel export API service (docs/api/features/export.md).
 * The server builds the .xlsx file, so there is no mock version.
 * Every function resolves to { blob, fileName } with all matching rows, not only the current page.
 */
import { API_ENDPOINTS } from '../constants/apiEndpoints';
import apiClient, { ApiError } from './apiClient';

const EXPORT_TIMEOUT_MS = 60000;
const FALLBACK_FILE_NAME = 'export.xlsx';

export const IS_EXPORT_AVAILABLE = import.meta.env.VITE_USE_MOCK !== 'true';
export const EXPORT_UNAVAILABLE_MESSAGE = 'Export is not available in mock mode';

/** Content-Disposition: attachment; filename="restock-2026-12-29.xlsx" */
function getFileName(headers) {
  const match = /filename="?([^";]+)"?/i.exec(headers['content-disposition'] ?? '');
  return match ? match[1] : FALLBACK_FILE_NAME;
}

async function requestExport(endpoint, query = {}) {
  if (!IS_EXPORT_AVAILABLE) throw new ApiError({ message: EXPORT_UNAVAILABLE_MESSAGE });

  // The API rejects empty filter values
  const params = Object.fromEntries(
    Object.entries(query).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  );
  const response = await apiClient.get(endpoint, {
    params,
    responseType: 'blob',
    timeout: EXPORT_TIMEOUT_MS,
    isFullResponse: true,
  });
  return { blob: response.data, fileName: getFileName(response.headers) };
}

/** GET /api/ingredients/export */
export function exportIngredients({ isDeleted = false, search, categoryId, status } = {}) {
  return requestExport(API_ENDPOINTS.INGREDIENTS_EXPORT, {
    is_deleted: isDeleted,
    search,
    category_id: categoryId,
    status,
  });
}

/** GET /api/categories/export */
export function exportCategories({ isDeleted = false } = {}) {
  return requestExport(API_ENDPOINTS.CATEGORIES_EXPORT, { is_deleted: isDeleted });
}

/** GET /api/stock-transactions/export */
export function exportStockTransactions({
  ingredientId,
  type,
  reason,
  from,
  to,
  sort,
  order,
} = {}) {
  return requestExport(API_ENDPOINTS.STOCK_TRANSACTIONS_EXPORT, {
    ingredient_id: ingredientId,
    type,
    reason,
    from,
    to,
    sort,
    order,
  });
}

/** GET /api/stock-alerts/export */
export function exportRestock() {
  return requestExport(API_ENDPOINTS.STOCK_ALERTS_EXPORT);
}
