import { ApiError } from '../apiClient';

export const MOCK_CATEGORIES = [
  {
    id: 1,
    code: 'COF-001',
    name: 'Coffee',
    description: 'Beans and ground coffee',
    is_deleted: false,
    ingredient_count: 2,
    created_at: '2026-12-01T02:00:00.000Z',
  },
  {
    id: 3,
    code: 'DAI-003',
    name: 'Dairy',
    description: 'Milk and cream',
    is_deleted: false,
    ingredient_count: 3,
    created_at: '2026-12-01T02:00:00.000Z',
  },
  {
    id: 6,
    code: 'PAC-006',
    name: 'Packaging',
    description: 'Cups, straws and napkins',
    is_deleted: false,
    ingredient_count: 3,
    created_at: '2026-12-02T02:00:00.000Z',
  },
  {
    id: 4,
    code: 'SYR-004',
    name: 'Syrup & Sauce',
    description: 'Flavored syrups and sauces',
    is_deleted: false,
    ingredient_count: 2,
    created_at: '2026-12-02T02:00:00.000Z',
  },
  {
    id: 2,
    code: 'TEA-002',
    name: 'Tea & Powder',
    description: 'Tea leaves and drink powders',
    is_deleted: false,
    ingredient_count: 3,
    created_at: '2026-12-01T02:00:00.000Z',
  },
  {
    id: 5,
    code: 'TOP-005',
    name: 'Toppings',
    description: 'Pearls, jelly and other toppings',
    is_deleted: false,
    ingredient_count: 2,
    created_at: '2026-12-15T02:00:00.000Z',
  },
  {
    id: 7,
    code: 'OLD-007',
    name: 'Old Supplies',
    description: 'Already deleted: use it to test the trash and restore',
    is_deleted: true,
    ingredient_count: 0,
    created_at: '2026-12-21T07:24:15.000Z',
  },
];

const wait = () => new Promise((resolve) => setTimeout(resolve, 350));

function byName(a, b) {
  return a.name.localeCompare(b.name) || a.code.localeCompare(b.code);
}

// Same rule as the BE: first 3 letters of the name (accents removed), or CAT
function makeCode(name, id) {
  const letters = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^A-Za-z]/g, '')
    .slice(0, 3)
    .toUpperCase();
  return `${letters || 'CAT'}-${String(id).padStart(3, '0')}`;
}

function findActive(id) {
  const category = MOCK_CATEGORIES.find((item) => item.id === id && !item.is_deleted);
  if (!category) {
    throw new ApiError({ status: 404, message: 'Category not found' });
  }
  return category;
}

export async function getMockCategories({ page = 1, limit = 10, isDeleted = false } = {}) {
  await wait();

  const rows = MOCK_CATEGORIES.filter((category) => category.is_deleted === isDeleted).sort(byName);
  const total = rows.length;
  const startIndex = (page - 1) * limit;

  return {
    success: true,
    message: 'Success',
    data: rows.slice(startIndex, startIndex + limit),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function createMockCategory({ name, description, image }) {
  await wait();

  const id = Math.max(0, ...MOCK_CATEGORIES.map((category) => category.id)) + 1;
  const category = {
    id,
    code: makeCode(name, id),
    name,
    description,
    image: image ?? null,
    is_deleted: false,
    ingredient_count: 0,
    created_at: new Date().toISOString(),
  };
  MOCK_CATEGORIES.push(category);

  return { success: true, message: 'Category created', data: category };
}

export async function updateMockCategory(id, { name, description, image }) {
  await wait();

  const category = findActive(id);
  category.name = name;
  category.description = description;
  if (image !== undefined) {
    category.image = image;
  }

  return { success: true, message: 'Category updated', data: category };
}

// Soft delete: the category and its active ingredients are marked deleted
export async function deleteMockCategory(id) {
  await wait();

  const category = findActive(id);
  const deletedIngredients = category.ingredient_count;
  category.is_deleted = true;
  category.ingredient_count = 0;

  return {
    success: true,
    message: 'Category deleted',
    data: { id, deleted_ingredients: deletedIngredients },
  };
}

// Restores the category only; its ingredients stay deleted (same rule as the BE)
export async function restoreMockCategory(id) {
  await wait();

  const category = MOCK_CATEGORIES.find((item) => item.id === id);
  if (!category) {
    throw new ApiError({ status: 404, message: 'Category not found' });
  }
  if (!category.is_deleted) {
    throw new ApiError({ status: 400, message: 'Category is not deleted' });
  }
  category.is_deleted = false;
  category.ingredient_count = 0;

  return { success: true, message: 'Category restored successfully', data: category };
}
