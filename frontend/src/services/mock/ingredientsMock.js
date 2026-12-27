import { ApiError } from '../apiClient';
import { getStockStatus } from '../../utils/stockHelpers';
import { MOCK_CATEGORIES } from './categoriesMock';

const MOCK_DELAY_MS = 350;
const MOCK_USER_NAME = 'Mock Owner';
const categoriesById = new Map(MOCK_CATEGORIES.map((category) => [category.id, category]));
const stockTransactions = [];
let nextTransactionId = 1;

function createIngredient({
  id,
  categoryId,
  name,
  quantity,
  unit,
  minimumStock,
  isDeleted,
  createdAt,
  updatedAt,
  image,
}) {
  const category = categoriesById.get(categoryId);
  const numericQuantity = Number(quantity);
  const numericMinimumStock = Number(minimumStock);

  return {
    id,
    code: `${category.code}-${String(id).padStart(6, '0')}`,
    name,
    category_id: categoryId,
    category_name: category.name,
    quantity: numericQuantity,
    unit,
    minimum_stock: numericMinimumStock,
    status: getStockStatus(numericQuantity, numericMinimumStock).key,
    is_deleted: isDeleted,
    created_at: createdAt,
    updated_at: updatedAt,
    image: image ?? null,
  };
}

const ingredients = [
  createIngredient({
    id: 1,
    categoryId: 1,
    name: 'Arabica Coffee Beans',
    quantity: 22.5,
    unit: 'kg',
    minimumStock: 5,
    isDeleted: false,
    createdAt: '2026-12-01T08:30:00.000Z',
    updatedAt: '2026-12-18T21:30:00.000Z',
  }),
  createIngredient({
    id: 2,
    categoryId: 1,
    name: 'Robusta Coffee Beans',
    quantity: 3,
    unit: 'kg',
    minimumStock: 5,
    isDeleted: false,
    createdAt: '2026-12-01T08:35:00.000Z',
    updatedAt: '2026-12-18T21:30:00.000Z',
  }),
  createIngredient({
    id: 3,
    categoryId: 2,
    name: 'Black Tea Leaves',
    quantity: 1.8,
    unit: 'kg',
    minimumStock: 2,
    isDeleted: false,
    createdAt: '2026-12-01T08:40:00.000Z',
    updatedAt: '2026-12-16T14:00:00.000Z',
  }),
  createIngredient({
    id: 4,
    categoryId: 2,
    name: 'Matcha Powder',
    quantity: 0,
    unit: 'kg',
    minimumStock: 1,
    isDeleted: false,
    createdAt: '2026-12-02T09:00:00.000Z',
    updatedAt: '2026-12-15T18:00:00.000Z',
  }),
  createIngredient({
    id: 5,
    categoryId: 2,
    name: 'Milk Tea Powder',
    quantity: 10.5,
    unit: 'kg',
    minimumStock: 3,
    isDeleted: false,
    createdAt: '2026-12-02T09:05:00.000Z',
    updatedAt: '2026-12-15T18:00:00.000Z',
  }),
  createIngredient({
    id: 6,
    categoryId: 3,
    name: 'Fresh Milk',
    quantity: 13.5,
    unit: 'liters',
    minimumStock: 10,
    isDeleted: false,
    createdAt: '2026-12-02T08:00:00.000Z',
    updatedAt: '2026-12-18T21:30:00.000Z',
  }),
  createIngredient({
    id: 7,
    categoryId: 3,
    name: 'Condensed Milk',
    quantity: 3,
    unit: 'cans',
    minimumStock: 6,
    isDeleted: false,
    createdAt: '2026-12-02T09:10:00.000Z',
    updatedAt: '2026-12-17T18:00:00.000Z',
  }),
  createIngredient({
    id: 8,
    categoryId: 3,
    name: 'Whipping Cream',
    quantity: 4.5,
    unit: 'liters',
    minimumStock: 3,
    isDeleted: false,
    createdAt: '2026-12-03T08:30:00.000Z',
    updatedAt: '2026-12-18T21:30:00.000Z',
  }),
  createIngredient({
    id: 9,
    categoryId: 4,
    name: 'Brown Sugar Syrup',
    quantity: 9,
    unit: 'bottles',
    minimumStock: 4,
    isDeleted: false,
    createdAt: '2026-12-03T08:40:00.000Z',
    updatedAt: '2026-12-16T18:00:00.000Z',
  }),
  createIngredient({
    id: 10,
    categoryId: 4,
    name: 'Caramel Sauce',
    quantity: 2,
    unit: 'bottles',
    minimumStock: 3,
    isDeleted: false,
    createdAt: '2026-12-03T08:45:00.000Z',
    updatedAt: '2026-12-15T14:00:00.000Z',
  }),
  createIngredient({
    id: 11,
    categoryId: 4,
    name: 'Hazelnut Syrup',
    quantity: 0,
    unit: 'bottles',
    minimumStock: 2,
    isDeleted: true,
    createdAt: '2026-12-03T08:50:00.000Z',
    updatedAt: '2026-12-10T18:00:00.000Z',
  }),
  createIngredient({
    id: 12,
    categoryId: 5,
    name: 'Tapioca Pearls',
    quantity: 9,
    unit: 'kg',
    minimumStock: 4,
    isDeleted: false,
    createdAt: '2026-12-02T09:20:00.000Z',
    updatedAt: '2026-12-16T18:00:00.000Z',
  }),
  createIngredient({
    id: 13,
    categoryId: 5,
    name: 'Coconut Jelly',
    quantity: 2.5,
    unit: 'kg',
    minimumStock: 2,
    isDeleted: false,
    createdAt: '2026-12-04T09:00:00.000Z',
    updatedAt: '2026-12-13T18:00:00.000Z',
  }),
  createIngredient({
    id: 14,
    categoryId: 6,
    name: 'Plastic Cups 500ml',
    quantity: 1290,
    unit: 'pcs',
    minimumStock: 200,
    isDeleted: false,
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-18T21:30:00.000Z',
  }),
  createIngredient({
    id: 15,
    categoryId: 6,
    name: 'Straws',
    quantity: 0,
    unit: 'pcs',
    minimumStock: 300,
    isDeleted: false,
    createdAt: '2026-12-01T09:10:00.000Z',
    updatedAt: '2026-12-15T18:00:00.000Z',
  }),
  createIngredient({
    id: 16,
    categoryId: 6,
    name: 'Paper Napkins',
    quantity: 5,
    unit: 'packs',
    minimumStock: 10,
    isDeleted: false,
    createdAt: '2026-12-01T09:20:00.000Z',
    updatedAt: '2026-12-16T18:00:00.000Z',
  }),
];

let nextIngredientId = Math.max(...ingredients.map((ingredient) => ingredient.id)) + 1;

function delay() {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
}

function createValidationError(errors) {
  return new ApiError({
    status: 400,
    message: 'Please correct the highlighted ingredient fields.',
    errors,
  });
}

function hasAtMostTwoDecimals(value) {
  return Math.abs(value * 100 - Math.round(value * 100)) < 1e-8;
}

function recordStockTransaction(
  ingredient,
  { type, quantity, before, after, reason, note, createdAt }
) {
  stockTransactions.unshift({
    transaction_id: nextTransactionId++,
    ingredient_id: ingredient.id,
    ingredient_code: ingredient.code,
    ingredient_name: ingredient.name,
    unit: ingredient.unit,
    type,
    quantity,
    quantity_before: before,
    quantity_after: after,
    difference: after - before,
    reason,
    note,
    status: ingredient.status,
    created_at: createdAt,
    user_name: MOCK_USER_NAME,
  });
}

function validateIngredients(rows) {
  const errors = [];

  rows.forEach((row = {}, index) => {
    const name = typeof row.name === 'string' ? row.name.trim() : '';
    const category = categoriesById.get(Number(row.category_id));
    const hasQuantity =
      row.quantity !== undefined && row.quantity !== null && String(row.quantity).trim() !== '';
    const quantity = Number(row.quantity);
    const minimumStock = Number(row.minimum_stock ?? 0);
    const unit = typeof row.unit === 'string' ? row.unit.trim() : '';

    if (!name) {
      errors.push({ field: `ingredients.${index}.name`, message: 'Ingredient name is required.' });
    } else if (name.length > 150) {
      errors.push({
        field: `ingredients.${index}.name`,
        message: 'Ingredient name must be at most 150 characters.',
      });
    }

    if (!Number.isInteger(Number(row.category_id)) || Number(row.category_id) <= 0) {
      errors.push({ field: `ingredients.${index}.category_id`, message: 'Category is required.' });
    } else if (!category) {
      errors.push({ field: `ingredients.${index}.category_id`, message: 'Category not found.' });
    } else if (category.is_deleted) {
      errors.push({ field: `ingredients.${index}.category_id`, message: 'Category is deleted.' });
    }

    if (
      !hasQuantity ||
      !Number.isFinite(quantity) ||
      quantity < 0 ||
      !hasAtMostTwoDecimals(quantity)
    ) {
      errors.push({
        field: `ingredients.${index}.quantity`,
        message: 'Quantity must be 0 or greater and use at most 2 decimal places.',
      });
    }

    if (!unit) {
      errors.push({ field: `ingredients.${index}.unit`, message: 'Unit is required.' });
    } else if (unit.length > 20) {
      errors.push({
        field: `ingredients.${index}.unit`,
        message: 'Unit must be at most 20 characters.',
      });
    }

    if (!Number.isFinite(minimumStock) || minimumStock < 0 || !hasAtMostTwoDecimals(minimumStock)) {
      errors.push({
        field: `ingredients.${index}.minimum_stock`,
        message: 'Minimum stock must be 0 or greater and use at most 2 decimal places.',
      });
    }
  });

  if (errors.length) throw createValidationError(errors);
}

export async function getMockIngredients({
  page = 1,
  limit = 10,
  is_deleted = false,
  category_id,
  status,
  search,
} = {}) {
  await delay();

  const normalizedSearch = search?.trim().toLowerCase() || '';
  const filteredIngredients = ingredients
    .filter(
      (ingredient) =>
        ingredient.is_deleted === Boolean(is_deleted) &&
         (category_id === undefined ||
           category_id === null ||
           ingredient.category_id === Number(category_id)) &&
        (status === undefined ||
          status === null ||
          status === '' ||
          ingredient.status === status) &&
        (!normalizedSearch ||
          ingredient.name.toLowerCase().includes(normalizedSearch) ||
          ingredient.code?.toLowerCase().includes(normalizedSearch))
    )
    .sort((first, second) => new Date(second.created_at) - new Date(first.created_at));

  const total = filteredIngredients.length;
  const startIndex = (page - 1) * limit;

  return {
    success: true,
    message: 'Success',
    data: filteredIngredients
      .slice(startIndex, startIndex + limit)
      .map((ingredient) => ({ ...ingredient })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function createMockIngredients(rows) {
  await delay();
  validateIngredients(rows);

  const createdAt = new Date().toISOString();
  const createdIngredients = rows.map((row) => {
    const categoryId = Number(row.category_id);
    const ingredient = createIngredient({
      id: nextIngredientId++,
      categoryId,
      name: row.name.trim(),
      quantity: Number(row.quantity),
      unit: row.unit.trim(),
      minimumStock: Number(row.minimum_stock ?? 0),
      isDeleted: false,
      createdAt,
      updatedAt: createdAt,
      image: row.image,
    });
    categoriesById.get(categoryId).ingredient_count += 1;
    ingredients.push(ingredient);
    if (ingredient.quantity > 0) {
      recordStockTransaction(ingredient, {
        type: 'IN',
        quantity: ingredient.quantity,
        before: 0,
        after: ingredient.quantity,
        reason: 'purchase',
        note: 'Initial stock',
        createdAt,
      });
    }
    return { ...ingredient };
  });

  return {
    success: true,
    message: createdIngredients.length === 1 ? 'Ingredient created' : 'Ingredients created',
    data: createdIngredients,
  };
}

export async function createMockIngredient(row) {
  const payload = await createMockIngredients([row]);
  return { ...payload, data: payload.data[0] };
}

export async function updateMockIngredient(id, values) {
  await delay();
  const ingredient = ingredients.find((item) => item.id === Number(id));
  if (!ingredient) throw new ApiError({ status: 404, message: 'Ingredient not found.' });
  if (ingredient.is_deleted) {
    throw new ApiError({ status: 400, message: 'Ingredient is deleted.' });
  }

  const name = typeof values.name === 'string' ? values.name.trim() : '';
  const categoryId = Number(values.category_id);
  const unit = typeof values.unit === 'string' ? values.unit.trim() : '';
  const minimumStock = Number(values.minimum_stock);
  const category = categoriesById.get(categoryId);
  const errors = [];

  if (!name) errors.push({ field: 'name', message: 'Ingredient name is required.' });
  else if (name.length > 150) {
    errors.push({ field: 'name', message: 'Ingredient name must be at most 150 characters.' });
  }
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    errors.push({ field: 'category_id', message: 'Category is required.' });
  } else if (!category) {
    errors.push({ field: 'category_id', message: 'Category not found.' });
  } else if (category.is_deleted) {
    errors.push({ field: 'category_id', message: 'Category is deleted.' });
  }
  if (!unit) errors.push({ field: 'unit', message: 'Unit is required.' });
  else if (unit.length > 20) {
    errors.push({ field: 'unit', message: 'Unit must be at most 20 characters.' });
  }
  if (!Number.isFinite(minimumStock) || minimumStock < 0 || !hasAtMostTwoDecimals(minimumStock)) {
    errors.push({ field: 'minimum_stock', message: 'Minimum stock must be 0 or greater.' });
  }
  if (errors.length) {
    throw new ApiError({ status: 400, message: 'Review the highlighted fields.', errors });
  }

  if (ingredient.category_id !== categoryId) {
    const previousCategory = categoriesById.get(ingredient.category_id);
    if (previousCategory) {
      previousCategory.ingredient_count = Math.max(0, previousCategory.ingredient_count - 1);
    }
    category.ingredient_count += 1;
  }

  ingredient.name = name;
  ingredient.category_id = categoryId;
  ingredient.category_name = category.name;
  ingredient.unit = unit;
  ingredient.minimum_stock = minimumStock;
  ingredient.status = getStockStatus(ingredient.quantity, minimumStock).key;
  if (values.image !== undefined) ingredient.image = values.image;
  ingredient.updated_at = new Date().toISOString();

  return { success: true, message: 'Ingredient updated', data: { ...ingredient } };
}

export async function deleteMockIngredient(id) {
  await delay();
  const ingredient = ingredients.find((item) => item.id === Number(id));
  if (!ingredient || ingredient.is_deleted) {
    throw new ApiError({ status: 404, message: 'Ingredient not found.' });
  }

  const before = ingredient.quantity;
  const deletedAt = new Date().toISOString();
  ingredient.last_quantity = before;
  ingredient.deleted_at = deletedAt;
  ingredient.deleted_by_name = MOCK_USER_NAME;
  if (before > 0) {
    ingredient.quantity = 0;
    ingredient.status = getStockStatus(0, ingredient.minimum_stock).key;
    recordStockTransaction(ingredient, {
      type: 'OUT',
      quantity: before,
      before,
      after: 0,
      reason: 'deleted',
      note: 'Deleted ingredient',
      createdAt: deletedAt,
    });
  }
  const category = categoriesById.get(ingredient.category_id);
  if (category) category.ingredient_count = Math.max(0, category.ingredient_count - 1);
  ingredient.is_deleted = true;
  ingredient.updated_at = deletedAt;

  return { success: true, message: 'Ingredient deleted', data: { id: ingredient.id } };
}

export async function restoreMockIngredient(id) {
  await delay();
  const ingredient = ingredients.find((item) => item.id === Number(id));
  if (!ingredient) throw new ApiError({ status: 404, message: 'Ingredient not found.' });
  if (!ingredient.is_deleted) {
    throw new ApiError({ status: 400, message: 'Ingredient is not deleted.' });
  }

  const category = categoriesById.get(ingredient.category_id);
  if (category) {
    category.is_deleted = false;
    category.ingredient_count += 1;
  }
  ingredient.is_deleted = false;
  ingredient.quantity = 0;
  ingredient.status = getStockStatus(0, ingredient.minimum_stock).key;
  ingredient.updated_at = new Date().toISOString();

  return { success: true, message: 'Ingredient restored', data: { ...ingredient } };
}
