import { API_ENDPOINTS } from '../constants/apiEndpoints';
import { DEFAULT_LIMIT, DEFAULT_PAGE } from '../constants/pagination';
import { STOCK_STATUS } from '../constants/stockStatus';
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

export async function getInventoryAlertCount() {
  const [outOfStock, lowStock] = await Promise.all([
    getIngredients({ limit: 1, status: STOCK_STATUS.OUT_OF_STOCK }),
    getIngredients({ limit: 1, status: STOCK_STATUS.LOW_STOCK }),
  ]);

  return outOfStock.meta.total + lowStock.meta.total;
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

  const createdIngredients = [];
  for (const [index, ingredient] of ingredients.entries()) {
    try {
      const payload = await createIngredient(ingredient);
      createdIngredients.push(payload?.data);
    } catch (error) {
      const requestError =
        Array.isArray(error?.errors) && error.errors.length
          ? new ApiError({
              status: error.status,
              message: error.message,
              errors: error.errors.map((item) => ({
                field: `ingredients.${index}.${item.field}`,
                message: item.message,
              })),
            })
          : error;

      requestError.partialData = createdIngredients;
      requestError.failedIndex = index;
      if (createdIngredients.length > 0) notifyInventoryChanged();
      throw requestError;
    }
  }

  if (createdIngredients.length > 0) notifyInventoryChanged();
  return {
    success: true,
    message: createdIngredients.length === 1 ? 'Ingredient created' : 'Ingredients created',
    data: createdIngredients,
  };
}
