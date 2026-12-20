import { API_ENDPOINTS } from '../constants/apiEndpoints';
import { DEFAULT_LIMIT, DEFAULT_PAGE } from '../constants/pagination';
import apiClient, { ApiError } from './apiClient';
import {
  createMockIngredient,
  createMockIngredients,
  getMockIngredientTransactions,
  getMockIngredients,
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
} = {}) {
  const payload = USE_MOCK
    ? await getMockIngredients({ page, limit })
    : await apiClient.get(API_ENDPOINTS.INGREDIENTS, {
        params: {
          page,
          limit,
        },
      });
  return normalizeList(payload, page, limit);
}

export async function createIngredient(ingredient) {
  if (USE_MOCK) return createMockIngredient(ingredient);

  return apiClient.post(API_ENDPOINTS.INGREDIENTS, ingredient);
}

export async function createIngredients(ingredients) {
  if (USE_MOCK) return createMockIngredients(ingredients);

  const createdIngredients = [];
  for (const [index, ingredient] of ingredients.entries()) {
    try {
      const payload = await createIngredient(ingredient);
      createdIngredients.push(payload?.data);
    } catch (error) {
      const requestError = Array.isArray(error?.errors) && error.errors.length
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
      throw requestError;
    }
  }

  return {
    success: true,
    message: createdIngredients.length === 1 ? 'Ingredient created' : 'Ingredients created',
    data: createdIngredients,
  };
}

export async function getIngredientTransactions(
  id,
  { page = DEFAULT_PAGE, limit = DEFAULT_LIMIT } = {}
) {
  const payload = USE_MOCK
    ? await getMockIngredientTransactions(id, { page, limit })
    : await apiClient.get(API_ENDPOINTS.STOCK_TRANSACTIONS, {
        params: { ingredient_id: id, page, limit },
      });

  return normalizeList(payload, page, limit);
}
