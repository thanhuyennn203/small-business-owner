import pool from '../config/db.js';
import AppError from '../utils/AppError.js';
import { paginateMeta } from '../utils/response.js';
import {
  generateTemporaryIngredientCode,
  generateIngredientCode,
} from '../utils/ingredientCode.js';
import {
  deleteOldImage,
  getImageValidationError,
  validateImageUrl,
} from './upload.service.js';
import { withImageMutation } from '../utils/image-cleanup-lock.js';

const parsePositiveInteger = (value, defaultValue) => {
  if (value === undefined) {
    return defaultValue;
  }

  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return NaN;
  }

  return Number(value);
};

// Calculate stock status based on quantity and minimum stock
const stockStatusSql = `
  CASE
    WHEN i.quantity <= 0 THEN 'out_of_stock'
    WHEN i.quantity <= i.minimum_stock THEN 'low_stock'
    ELSE 'in_stock'
  END
`;

// Common ingredient response fields
const ingredientFields = `
  i.id,
  i.code,
  i.name,
  i.image,
  i.category_id,
  c.name AS category_name,
  i.quantity,
  i.unit,
  i.minimum_stock,
  ${stockStatusSql} AS status,
  i.is_deleted,
  i.last_quantity,
  i.deleted_at,
  deleted_user.name AS deleted_by_name,
  i.created_at,
  i.updated_at
`;

export const getAll = async (query = {}) => {
  const page = parsePositiveInteger(query.page, 1);
  const limit = parsePositiveInteger(query.limit, 10);

  const categoryId =
    query.category_id === undefined
      ? null
      : parsePositiveInteger(query.category_id);

  const errors = [];

  // Validate pagination
  if (!Number.isSafeInteger(page) || page < 1) {
    errors.push({
      field: 'page',
      message: 'Page must be a positive integer',
    });
  }

  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    errors.push({
      field: 'limit',
      message: 'Limit must be an integer between 1 and 100',
    });
  }

  // Validate category filter
  if (
    categoryId !== null &&
    (!Number.isSafeInteger(categoryId) ||
      categoryId < 1 ||
      categoryId > 2147483647)
  ) {
    errors.push({
      field: 'category_id',
      message: 'Category ID must be a positive integer',
    });
  }

  // Validate search
  if (query.search !== undefined && typeof query.search !== 'string') {
    errors.push({
      field: 'search',
      message: 'Search must be a string',
    });
  }

  // Validate stock status
  const validStatuses = ['out_of_stock', 'low_stock', 'in_stock'];

  if (query.status !== undefined && !validStatuses.includes(query.status)) {
    errors.push({
      field: 'status',
      message: 'Invalid status',
    });
  }

  // Validate soft-delete filter
  if (
    query.is_deleted !== undefined &&
    query.is_deleted !== 'true' &&
    query.is_deleted !== 'false'
  ) {
    errors.push({
      field: 'is_deleted',
      message: 'is_deleted must be true or false',
    });
  }

  if (errors.length > 0) {
    throw new AppError('Invalid query parameters', 400, errors);
  }

  const offset = (page - 1) * limit;

  if (!Number.isSafeInteger(offset)) {
    throw new AppError('Invalid query parameters', 400, [
      {
        field: 'page',
        message: 'Page is too large',
      },
    ]);
  }

  const isDeleted = query.is_deleted === 'true' ? 1 : 0;
  const status = query.status ?? null;

  // Escape LIKE wildcard characters so the keyword is literal
  const keyword = query.search?.trim() || '';

  const searchPattern = keyword
    ? '%' + keyword.replace(/[!%_]/g, (char) => '!' + char) + '%'
    : null;

  // Use the same filters for count and list queries
  const whereSql = `
    WHERE i.is_deleted = ?
      AND (? IS NULL OR i.category_id = ?)
      AND (
        ? IS NULL
        OR i.name LIKE ? ESCAPE '!'
        OR i.code LIKE ? ESCAPE '!'
      )
      AND (? IS NULL OR (${stockStatusSql}) = ?)
  `;

  const params = [
    isDeleted,
    categoryId,
    categoryId,
    searchPattern,
    searchPattern,
    searchPattern,
    status,
    status,
  ];

  // Count matching ingredients
  const [countRows] = await pool.query(
    `
      SELECT COUNT(*) AS total
      FROM ingredients i
      INNER JOIN categories c
        ON i.category_id = c.id
      ${whereSql}
    `,
    params,
  );

  const total = Number(countRows[0].total);

  // Get paginated ingredient list
  const [rows] = await pool.query(
    `
      SELECT ${ingredientFields}
      FROM ingredients i
      INNER JOIN categories c
        ON i.category_id = c.id
      LEFT JOIN users deleted_user
        ON i.deleted_by = deleted_user.id
      ${whereSql}
      ORDER BY i.created_at DESC, i.id DESC
      LIMIT ? OFFSET ?
    `,
    [...params, limit, offset],
  );

  return {
    data: rows.map((ingredient) => ({
      ...ingredient,
      is_deleted: Boolean(ingredient.is_deleted),
    })),
    meta: paginateMeta({ page, limit, total }),
  };
};

export const getById = async (ingredientId, db = pool) => {
  const id = parsePositiveInteger(ingredientId);

  // Validate ingredient ID
  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
    throw new AppError('Invalid ingredient ID', 400, [
      {
        field: 'id',
        message: 'Ingredient id must be an integer',
      },
    ]);
  }

  // Find active or deleted ingredient
  const [rows] = await db.query(
    `
    SELECT ${ingredientFields}
    FROM ingredients i
    INNER JOIN categories c
      ON i.category_id = c.id
    LEFT JOIN users deleted_user
      ON i.deleted_by = deleted_user.id
    WHERE i.id = ?
  `,
    [id],
  );

  // Handle ingredient not found
  if (rows.length === 0) {
    throw new AppError('Ingredient not found', 404);
  }

  return {
    ...rows[0],
    is_deleted: Boolean(rows[0].is_deleted),
  };
};
// Validate non-negative decimal values
const isValidDecimal = (value) => {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 99999999.99 &&
    /^\d+(\.\d{1,2})?$/.test(String(value))
  );
};
const validateIngredientInput = (body, { validateQuantity = true } = {}) => {
  const errors = [];

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Invalid request body', 400, [
      {
        field: 'body',
        message: 'Request body must be an object',
      },
    ]);
  }

  const { name, category_id, quantity, unit, minimum_stock } = body;

  // Validate name
  if (typeof name !== 'string' || name.trim().length === 0) {
    errors.push({
      field: 'name',
      message: 'Ingredient name is required',
    });
  } else if (name.trim().length > 150) {
    errors.push({
      field: 'name',
      message: 'Ingredient name must be at most 150 characters',
    });
  }

  // Validate category ID
  if (category_id === undefined || category_id === null) {
    errors.push({
      field: 'category_id',
      message: 'Category is required',
    });
  } else if (
    !Number.isSafeInteger(category_id) ||
    category_id < 1 ||
    category_id > 2147483647
  ) {
    errors.push({
      field: 'category_id',
      message: 'Category ID must be a positive integer',
    });
  }

  // Validate quantity
  if (validateQuantity && !isValidDecimal(quantity)) {
    errors.push({
      field: 'quantity',
      message:
        typeof quantity !== 'number' ||
        !Number.isFinite(quantity) ||
        quantity < 0
          ? 'Quantity must be 0 or greater'
          : 'Quantity must not exceed 99999999.99 and must have at most 2 decimal places',
    });
  }

  // Validate unit
  if (typeof unit !== 'string' || unit.trim().length === 0) {
    errors.push({
      field: 'unit',
      message: 'Unit is required',
    });
  } else if (unit.trim().length > 20) {
    errors.push({
      field: 'unit',
      message: 'Unit must be at most 20 characters',
    });
  }

  // Validate minimum stock
  if (!isValidDecimal(minimum_stock)) {
    errors.push({
      field: 'minimum_stock',
      message:
        typeof minimum_stock !== 'number' ||
        !Number.isFinite(minimum_stock) ||
        minimum_stock < 0
          ? 'Minimum stock must be 0 or greater'
          : 'Minimum stock must not exceed 99999999.99 and must have at most 2 decimal places',
    });
  }

  if (errors.length > 0) {
    throw new AppError('Invalid ingredient data', 400, errors);
  }

  return {
    name: name.trim(),
    category_id,
    ...(validateQuantity ? { quantity } : {}),
    unit: unit.trim(),
    minimum_stock,
  };
};

// Validate ingredient update input
const validateUpdateInput = (body) => {
  return validateIngredientInput(body, {
    validateQuantity: false,
  });
};
// Validate authenticated user ID
const validateUserId = (userId) => {
  if (!Number.isSafeInteger(userId) || userId < 1) {
    throw new AppError('Unauthorized', 401);
  }
};

// Execute ingredient operations within a DB transaction
const runIngredientTransaction = async (userId, operation) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Check user exists
    const [users] = await connection.query(
      'SELECT id FROM users WHERE id = ? FOR SHARE',
      [userId],
    );

    if (users.length === 0) {
      throw new AppError('Unauthorized', 401);
    }

    const result = await operation(connection);

    await connection.commit();

    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// Lock and validate an active category
const getActiveCategory = async (connection, categoryId) => {
  const [categories] = await connection.query(
    `
      SELECT id, code, is_deleted
      FROM categories
      WHERE id = ?
      FOR SHARE
    `,
    [categoryId],
  );

  if (categories.length === 0) {
    throw new AppError('Category not found', 400, [
      {
        field: 'category_id',
        message: 'Category not found',
      },
    ]);
  }

  const category = categories[0];

  if (category.is_deleted) {
    throw new AppError('Category is deleted', 400, [
      {
        field: 'category_id',
        message: 'Category is deleted',
      },
    ]);
  }

  return category;
};
// Insert one ingredient within an existing transaction
const createOne = async (connection, ingredient, userId, category) => {
  // Generate a temporary unique code
  const temporaryCode = generateTemporaryIngredientCode();

  // Insert ingredient with temporary code
  const [result] = await connection.query(
    `
      INSERT INTO ingredients (
        code,
        name,
        category_id,
        quantity,
        unit,
        minimum_stock,
        image
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    [
      temporaryCode,
      ingredient.name,
      ingredient.category_id,
      ingredient.quantity,
      ingredient.unit,
      ingredient.minimum_stock,
      ingredient.image ?? null,
    ],
  );

  const ingredientId = result.insertId;

  // Generate the final ingredient code
  const finalCode = generateIngredientCode(category.code, ingredientId);

  // Update the temporary code
  await connection.query(
    `
      UPDATE ingredients
      SET code = ?
      WHERE id = ?
    `,
    [finalCode, ingredientId],
  );

  // Record initial stock when quantity is positive
  if (ingredient.quantity > 0) {
    await connection.query(
      `
        INSERT INTO stock_transactions (
          ingredient_id,
          user_id,
          type,
          quantity,
          quantity_before,
          quantity_after,
          reason,
          note
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        ingredientId,
        userId,
        'IN',
        ingredient.quantity,
        0,
        ingredient.quantity,
        'purchase',
        'Initial stock',
      ],
    );
  }

  return getById(String(ingredientId), connection);
};

// Create a single ingredient
const createInternal = async (body, userId) => {
  validateUserId(userId);

  const ingredient = validateIngredientInput(body);

  await validateImageUrl(body.image, 'ingredient');
  ingredient.image = body.image ?? null;

  return runIngredientTransaction(userId, async (connection) => {
    const category = await getActiveCategory(
      connection,
      ingredient.category_id,
    );

    return createOne(connection, ingredient, userId, category);
  });
};

// Identify the invalid ingredient in a bulk request
const addErrorIndex = (error, index) => {
  if (error instanceof AppError && Array.isArray(error.errors)) {
    return new AppError(
      error.message,
      error.statusCode,
      error.errors.map((item) => ({
        ...item,
        field:
          item.field === 'body'
            ? `ingredients[${index}]`
            : `ingredients[${index}].${item.field}`,
      })),
    );
  }

  return error;
};

// Create multiple ingredients in one transaction
const createBulkInternal = async (body, userId) => {
  validateUserId(userId);

  // Validate bulk request body
  if (
    !body ||
    !Array.isArray(body.ingredients) ||
    body.ingredients.length === 0 ||
    body.ingredients.length > 100
  ) {
    throw new AppError('Invalid bulk ingredient data', 400, [
      {
        field: 'ingredients',
        message: 'Ingredients must contain between 1 and 100 items',
      },
    ]);
  }

  // Validate all ingredients (including optional image URLs)
  const validationErrors = [];
  const ingredients = [];

  for (let index = 0; index < body.ingredients.length; index++) {
    const item = body.ingredients[index];
    let validated = null;

    try {
      validated = validateIngredientInput(item);
    } catch (error) {
      if (!(error instanceof AppError) || !Array.isArray(error.errors)) {
        throw error;
      }

      validationErrors.push(...addErrorIndex(error, index).errors);
    }

    if (item && typeof item === 'object' && !Array.isArray(item)) {
      const imageError = await getImageValidationError(
        item.image,
        'ingredient',
        `ingredients[${index}].image`,
      );

      if (imageError) {
        validationErrors.push(imageError);
      } else if (validated) {
        validated.image = item.image ?? null;
      }
    }

    ingredients.push(validated);
  }

  if (validationErrors.length > 0) {
    throw new AppError('Invalid bulk ingredient data', 400, validationErrors);
  }

  return runIngredientTransaction(userId, async (connection) => {
    const createdIngredients = [];
    const categories = new Map();
    const categoryErrors = [];

    // Lock categories in ascending ID order before inserting
    const categoryIds = [
      ...new Set(ingredients.map((item) => item.category_id)),
    ].sort((a, b) => a - b);

    for (const categoryId of categoryIds) {
      try {
        const category = await getActiveCategory(connection, categoryId);

        categories.set(categoryId, category);
      } catch (error) {
        const indexes = ingredients.flatMap((ingredient, index) =>
          ingredient.category_id === categoryId ? [index] : [],
        );

        if (!(error instanceof AppError) || !Array.isArray(error.errors)) {
          throw error;
        }

        for (const index of indexes) {
          categoryErrors.push(...addErrorIndex(error, index).errors);
        }
      }
    }

    if (categoryErrors.length > 0) {
      throw new AppError('Invalid bulk ingredient data', 400, categoryErrors);
    }

    // Create ingredients in the original request order
    for (let i = 0; i < ingredients.length; i++) {
      try {
        const ingredient = ingredients[i];

        const createdIngredient = await createOne(
          connection,
          ingredient,
          userId,
          categories.get(ingredient.category_id),
        );

        createdIngredients.push(createdIngredient);
      } catch (error) {
        throw addErrorIndex(error, i);
      }
    }

    return createdIngredients;
  });
};
// Get ingredient details with related stock transactions
export const getWithTransactions = async (ingredientId) => {
  // Get ingredient details, including deleted ingredients
  const ingredient = await getById(ingredientId);

  // Get related stock transactions
  const [transactions] = await pool.query(
    `
      SELECT
        st.id,
        st.ingredient_id,
        i.code AS ingredient_code,
        i.name AS ingredient_name,
        i.unit,
        st.user_id,
        u.name AS user_name,
        st.type,
        st.quantity,
        st.quantity_before,
        st.quantity_after,
        (
          st.quantity_after - st.quantity_before
        ) AS difference,
        st.reason,
        st.note,
        st.image,
        st.created_at
      FROM stock_transactions st
      INNER JOIN users u
        ON st.user_id = u.id
      INNER JOIN ingredients i
        ON st.ingredient_id = i.id
      WHERE st.ingredient_id = ?
      ORDER BY st.created_at DESC, st.id DESC
    `,
    [ingredient.id],
  );

  return {
    ingredient,
    transactions,
  };
};
// Validate ingredient ID
const validateIngredientId = (ingredientId) => {
  const id = parsePositiveInteger(ingredientId);

  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
    throw new AppError('Invalid ingredient ID', 400, [
      {
        field: 'id',
        message: 'Ingredient id must be an integer',
      },
    ]);
  }

  return id;
};

// Lock an existing ingredient for modification
const getLockedIngredient = async (connection, id) => {
  const [rows] = await connection.query(
    `
      SELECT id, category_id, quantity, is_deleted, image
      FROM ingredients
      WHERE id = ?
      FOR UPDATE
    `,
    [id],
  );

  if (rows.length === 0) {
    throw new AppError('Ingredient not found', 404);
  }

  return rows[0];
};

// Update ingredient information
const updateInternal = async (ingredientId, body, userId) => {
  validateUserId(userId);

  const id = validateIngredientId(ingredientId);
  const ingredient = validateUpdateInput(body);
  const image = body.image;

  await validateImageUrl(image, 'ingredient');

  let oldImage;

  const updatedIngredient = await runIngredientTransaction(
    userId,
    async (connection) => {
      // Lock and validate the target category first
      await getActiveCategory(connection, ingredient.category_id);

      // Lock and validate the ingredient
      const current = await getLockedIngredient(connection, id);

      if (current.is_deleted) {
        throw new AppError('Ingredient is deleted', 400);
      }

      oldImage = current.image;

      // Update allowed fields only
      await connection.query(
        `
          UPDATE ingredients
          SET
            name = ?,
            category_id = ?,
            unit = ?,
            minimum_stock = ?,
            image = ?,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `,
        [
          ingredient.name,
          ingredient.category_id,
          ingredient.unit,
          ingredient.minimum_stock,
          image === undefined ? current.image : image,
          id,
        ],
      );

      return getById(String(id), connection);
    },
  );

  await deleteOldImage(oldImage, image, 'ingredient');

  return updatedIngredient;
};
// Soft delete an ingredient
export const remove = async (ingredientId, userId) => {
  validateUserId(userId);

  const id = validateIngredientId(ingredientId);

  return runIngredientTransaction(userId, async (connection) => {
    // Lock the ingredient
    const ingredient = await getLockedIngredient(connection, id);

    // Reject an already-deleted ingredient
    if (ingredient.is_deleted) {
      throw new AppError('Ingredient not found', 404);
    }

    const quantity = Number(ingredient.quantity);

    // Record remaining stock as an OUT transaction
    if (quantity > 0) {
      await connection.query(
        `
          INSERT INTO stock_transactions (
            ingredient_id,
            user_id,
            type,
            quantity,
            quantity_before,
            quantity_after,
            reason,
            note
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          id,
          userId,
          'OUT',
          quantity,
          quantity,
          0,
          'deleted',
          'Deleted ingredient',
        ],
      );
    }

    // Soft delete, record deletion metadata and reset stock
    await connection.query(
      `
    UPDATE ingredients
    SET
      last_quantity = ?,
      deleted_at = CURRENT_TIMESTAMP,
      deleted_by = ?,
      quantity = 0,
      is_deleted = true,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `,
      [quantity, userId, id],
    );

    return { id };
  });
};
// Restore a soft-deleted ingredient
export const restore = async (ingredientId, userId) => {
  validateUserId(userId);

  const id = validateIngredientId(ingredientId);

  // Internal signal to retry if the category changes concurrently
  const categoryChanged = new Error(
    'Ingredient category changed during restore',
  );

  for (let attempt = 0; attempt < 3; attempt++) {
    // Identify the category before obtaining row locks
    const [rows] = await pool.query(
      'SELECT category_id FROM ingredients WHERE id = ?',
      [id],
    );

    if (rows.length === 0) {
      throw new AppError('Ingredient not found', 404);
    }

    const categoryId = rows[0].category_id;

    try {
      return await runIngredientTransaction(userId, async (connection) => {
        // Lock the category first
        const [categories] = await connection.query(
          `
              SELECT id, is_deleted
              FROM categories
              WHERE id = ?
              FOR UPDATE
            `,
          [categoryId],
        );

        // Lock the ingredient second
        const ingredient = await getLockedIngredient(connection, id);

        // Reject an active ingredient
        if (!ingredient.is_deleted) {
          throw new AppError('Ingredient is not deleted', 400);
        }

        // Retry if another request changed its category
        if (ingredient.category_id !== categoryId) {
          throw categoryChanged;
        }

        if (categories.length === 0) {
          throw new AppError('Category not found', 400);
        }

        // Restore the parent category if necessary
        if (categories[0].is_deleted) {
          await connection.query(
            `
                UPDATE categories
                SET is_deleted = false
                WHERE id = ?
              `,
            [categoryId],
          );
        }

        // Restore only the requested ingredient
        await connection.query(
          `
            UPDATE ingredients
            SET
              is_deleted = false,
              quantity = 0,
              last_quantity = NULL,
              deleted_at = NULL,
              deleted_by = NULL,
              updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `,
          [id],
        );

        return getById(String(id), connection);
      });
    } catch (error) {
      if (error !== categoryChanged) {
        throw error;
      }
    }
  }

  throw new AppError('Ingredient category changed. Please retry', 409);
};
export const create = withImageMutation(createInternal);
export const createBulk = withImageMutation(createBulkInternal);
export const update = withImageMutation(updateInternal);
