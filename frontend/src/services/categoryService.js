import { API_ENDPOINTS } from '../constants/apiEndpoints';
import { DEFAULT_LIMIT, DEFAULT_PAGE } from '../constants/pagination';
import apiClient from './apiClient';
import { notifyInventoryChanged } from './inventoryEvents';
import {
  createMockCategory,
  deleteMockCategory,
  getMockCategories,
  restoreMockCategory,
  updateMockCategory,
} from './mock/categoriesMock';
import { getMockCategory } from './mock/categoryDetailMock';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

/**
 * GET /api/categories?page=&limit=&is_deleted=
 *
 * Expected BE response:
 * {
 *   success: true,
 *   message: "Success",
 *   data: [{ id, code, name, description, ingredient_count, created_at }],
 *   meta: { page, limit, total, totalPages }
 * }
 */
export async function getCategories({
  page = DEFAULT_PAGE,
  limit = DEFAULT_LIMIT,
  isDeleted = false,
} = {}) {
  const payload = USE_MOCK
    ? await getMockCategories({ page, limit, isDeleted })
    : await apiClient.get(API_ENDPOINTS.CATEGORIES, {
        params: { page, limit, is_deleted: isDeleted },
      });

  const items = Array.isArray(payload?.data) ? payload.data : payload?.data?.items || [];
  const total = payload?.meta?.total ?? items.length;

  return {
    success: true,
    message: payload?.message || 'Success',
    data: items,
    meta: payload?.meta ?? {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

/** GET /api/categories/:id (the category and its active ingredients) */
export async function getCategory(id) {
  return USE_MOCK ? getMockCategory(id) : apiClient.get(`${API_ENDPOINTS.CATEGORIES}/${id}`);
}

/** POST /api/categories */
export async function createCategory(payload) {
  return USE_MOCK ? createMockCategory(payload) : apiClient.post(API_ENDPOINTS.CATEGORIES, payload);
}

/** PUT /api/categories/:id */
export async function updateCategory(id, payload) {
  return USE_MOCK
    ? updateMockCategory(id, payload)
    : apiClient.put(`${API_ENDPOINTS.CATEGORIES}/${id}`, payload);
}

/** DELETE /api/categories/:id (also deletes its active ingredients) */
export async function deleteCategory(id) {
  const result = USE_MOCK
    ? await deleteMockCategory(id)
    : await apiClient.delete(`${API_ENDPOINTS.CATEGORIES}/${id}`);
  // Its ingredients are gone too, so the sidebar's stock alert count must refresh
  notifyInventoryChanged();
  return result;
}

export async function restoreCategory(id) {
  return USE_MOCK
    ? restoreMockCategory(id)
    : apiClient.patch(`${API_ENDPOINTS.CATEGORIES}/${id}/restore`);
}
