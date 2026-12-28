/**
 * Ingredient import API service (docs/api/features/ingredients.md, "Spreadsheet import").
 * The server reads the .xlsx file, so there is no mock version.
 */
import { API_ENDPOINTS } from '../constants/apiEndpoints';
import apiClient, { ApiError } from './apiClient';
import { notifyInventoryChanged } from './inventoryEvents';

const UPLOAD_TIMEOUT_MS = 60000;

export const IS_IMPORT_AVAILABLE = import.meta.env.VITE_USE_MOCK !== 'true';
export const IMPORT_UNAVAILABLE_MESSAGE = 'Import is not available in mock mode';

function assertImportAvailable() {
  if (!IS_IMPORT_AVAILABLE) throw new ApiError({ message: IMPORT_UNAVAILABLE_MESSAGE });
}

/** GET /api/ingredients/import/template: returns the .xlsx file as a Blob. */
export async function getIngredientImportTemplate() {
  assertImportAvailable();
  return apiClient.get(API_ENDPOINTS.INGREDIENTS_IMPORT_TEMPLATE, { responseType: 'blob' });
}

/** POST /api/ingredients/import: all rows are saved, or none. Returns the created ingredients. */
export async function importIngredients(file) {
  assertImportAvailable();
  const formData = new FormData();
  formData.append('file', file);

  const payload = await apiClient.post(API_ENDPOINTS.INGREDIENTS_IMPORT, formData, {
    // Replaces the JSON default of apiClient. The browser adds the boundary.
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: UPLOAD_TIMEOUT_MS,
  });
  notifyInventoryChanged();
  return Array.isArray(payload?.data) ? payload.data : [];
}
