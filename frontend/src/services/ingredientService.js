import { API_ENDPOINTS } from '../constants/apiEndpoints';
import { DEFAULT_LIMIT, DEFAULT_PAGE } from '../constants/pagination';
import apiClient, { ApiError } from './apiClient';
import { notifyInventoryChanged } from './inventoryEvents';
import {
  createMockIngredient,
  createMockIngredients,
  deleteMockIngredient,
  getMockIngredients,
  restoreMockIngredient,
  updateMockIngredient,
} from './mock/ingredientsMock';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

function normalizeList(payload, page, limit) {
  const data = Array.isArray(payload?.data) ? payload.data : payload?.data?.items || [];
  const total = Number(payload?.meta?.total ?? data.length);
  return {
    data,
    meta: payload?.meta ?? {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getIngredients({
  page = DEFAULT_PAGE,
  limit = DEFAULT_LIMIT,
  is_deleted = false,
  category_id,
  status,
  search,
} = {}) {
  const payload = USE_MOCK
    ? await getMockIngredients({ page, limit, is_deleted, category_id, status, search })
    : await apiClient.get(API_ENDPOINTS.INGREDIENTS, {
        params: {
          page,
          limit,
          is_deleted,
          category_id,
          status,
          search,
        },
      });
  return normalizeList(payload, page, limit);
}

export async function createIngredient(ingredient) {
  const result = USE_MOCK
    ? await createMockIngredient(ingredient)
    : await apiClient.post(API_ENDPOINTS.INGREDIENTS, ingredient);
  notifyInventoryChanged();
  return result;
}

export async function updateIngredient(id, ingredient) {
  const result = USE_MOCK
    ? await updateMockIngredient(id, ingredient)
    : await apiClient.put(`${API_ENDPOINTS.INGREDIENTS}/${id}`, ingredient);
  notifyInventoryChanged();
  return result;
}

export async function deleteIngredient(id) {
  const result = USE_MOCK
    ? await deleteMockIngredient(id)
    : await apiClient.delete(`${API_ENDPOINTS.INGREDIENTS}/${id}`);
  notifyInventoryChanged();
  return result;
}

export async function restoreIngredient(id) {
  const result = USE_MOCK
    ? await restoreMockIngredient(id)
    : await apiClient.patch(`${API_ENDPOINTS.INGREDIENTS}/${id}/restore`);
  notifyInventoryChanged();
  return result;
}

export async function createIngredients(ingredients) {
  if (USE_MOCK) {
    const result = await createMockIngredients(ingredients);
    notifyInventoryChanged();
    return result;
  }

  if (ingredients.length === 1) {
    try {
      const payload = await createIngredient(ingredients[0]);
      return {
        success: true,
        message: payload?.message || 'Ingredient created',
        data: payload?.data ? [payload.data] : [],
      };
    } catch (error) {
      if (Array.isArray(error?.errors) && error.errors.length) {
        throw new ApiError({
          status: error.status,
          message: error.message,
          errors: error.errors.map((item) => ({
            field: `ingredients[0].${item.field}`,
            message: item.message,
          })),
        });
      }
      throw error;
    }
  }

  // Atomic all-or-nothing bulk endpoint so a failing row never saves earlier rows.
  const payload = await apiClient.post(API_ENDPOINTS.INGREDIENTS_BULK, { ingredients });
  notifyInventoryChanged();
  const created = Array.isArray(payload?.data) ? payload.data : [];
  return {
    success: true,
    message:
      payload?.message || (created.length === 1 ? 'Ingredient created' : 'Ingredients created'),
    data: created,
  };
}
