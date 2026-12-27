import { ApiError } from '../apiClient';
import { MOCK_CATEGORIES } from './categoriesMock';
import { getMockIngredients } from './ingredientsMock';

// Same shape as GET /api/categories/:id: the category plus its active ingredients, A–Z
// Kept in its own file because ingredientsMock already imports categoriesMock
export async function getMockCategory(id) {
  const category = MOCK_CATEGORIES.find((item) => item.id === Number(id));
  if (!category) {
    throw new ApiError({ status: 404, message: 'Category not found' });
  }

  const { data } = await getMockIngredients({ page: 1, limit: 1000 });
  const ingredients = category.is_deleted
    ? []
    : data
        .filter((ingredient) => ingredient.category_id === category.id)
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(({ id: ingredientId, code, name, quantity, unit, minimum_stock, image }) => ({
          id: ingredientId,
          code,
          name,
          quantity,
          unit,
          minimum_stock,
          image,
        }));

  return {
    success: true,
    message: 'Success',
    data: { ...category, ingredient_count: ingredients.length, ingredients },
  };
}
