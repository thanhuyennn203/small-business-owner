import { ApiError } from '../apiClient';

const MOCK_CATEGORIES = [
 {
    id: 1,
    name: 'Coffee',
    description: 'Whole beans and ground coffee used for espresso and brewed drinks',
    image: null,
    ingredient_count: 3,
    created_at: '2026-12-01T02:00:00.000Z',
  },
  {
    id: 2,
    name: 'Dairy',
    description: 'Fresh milk, cream and other dairy products',
    image: null,
    ingredient_count: 3,
    created_at: '2026-12-01T02:00:00.000Z',
  },
  {
    id: 3,
    name: 'Tea & Powder',
    description: 'Tea leaves and flavored powders such as matcha and cocoa',
    image: null,
    ingredient_count: 3,
    created_at: '2026-12-01T02:00:00.000Z',
  },
  {
    id: 4,
    name: 'Syrup & Sweeteners',
    description: 'Flavored syrups, sugar and other sweeteners',
    image: null,
    ingredient_count: 3,
    created_at: '2026-12-02T02:00:00.000Z',
  },
  {
    id: 5,
    name: 'Packaging',
    description: 'Cups, lids, straws and other take-away supplies',
    image: null,
    ingredient_count: 2,
    created_at: '2026-12-02T02:00:00.000Z',
  },
  {
    id: 6,
    name: 'Seasonal',
    description: null,
    image: null,
    ingredient_count: 0,
    created_at: '2026-12-15T02:00:00.000Z',
  },
];

export async function getMockCategories({ page = 1, limit = 10 } = {}) {
  await new Promise((resolve) => setTimeout(resolve, 350));

  const total = MOCK_CATEGORIES.length;
  const startIndex = (page - 1) * limit;
  const paginatedItems = MOCK_CATEGORIES.slice(startIndex, startIndex + limit);

  return {
    success: true,
    message: 'Success',
    data: paginatedItems,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function createMockCategory({ name, description }) {
  await new Promise((resolve) => setTimeout(resolve, 350));

  const isDuplicate = MOCK_CATEGORIES.some(
    (category) => category.name.toLowerCase() === name.toLowerCase()
  );
  if (isDuplicate) {
    throw new ApiError({
      status: 409,
      message: 'Category name already exists',
      errors: [{ field: 'name', message: 'Category name already exists' }],
    });
  }

  const category = {
    id: Math.max(0, ...MOCK_CATEGORIES.map(({ id }) => id)) + 1,
    name,
    description,
    image: null,
    ingredient_count: 0,
    created_at: new Date().toISOString(),
  };
  MOCK_CATEGORIES.push(category);

  return { success: true, message: 'Success', data: category };
}