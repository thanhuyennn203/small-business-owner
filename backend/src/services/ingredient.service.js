import pool from "../config/db.js";
import AppError from "../utils/AppError.js";
import { buildMeta } from "../utils/response.js";

const parsePositiveInteger = (value, defaultValue) => {
  if (value === undefined) {
    return defaultValue;
  }

  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return NaN;
  }

  return Number(value);
};

export const getAll = async (query = {}) => {
  const page = parsePositiveInteger(query.page, 1);
  const limit = parsePositiveInteger(query.limit, 10);
  const errors = [];

  // Validate pagination
  if (!Number.isSafeInteger(page) || page < 1) {
    errors.push({
      field: "page",
      message: "Page must be a positive integer",
    });
  }

  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    errors.push({
      field: "limit",
      message: "Limit must be an integer between 1 and 100",
    });
  }

  // Validate include_deleted
  if (
    query.include_deleted !== undefined &&
    query.include_deleted !== "true" &&
    query.include_deleted !== "false"
  ) {
    errors.push({
      field: "include_deleted",
      message: "Include deleted must be true or false",
    });
  }

  if (errors.length > 0) {
    throw new AppError("Invalid query parameters", 400, errors);
  }

  const includeDeleted = query.include_deleted === "true";
  const offset = (page - 1) * limit;

  if (!Number.isSafeInteger(offset)) {
    throw new AppError("Invalid query parameters", 400, [
      {
        field: "page",
        message: "Page is too large",
      },
    ]);
  }

  // Count ingredients
  const [countRows] = await pool.query(
    `
        SELECT COUNT(*) AS total
        FROM ingredients
        WHERE (? = 1 OR is_deleted = FALSE)
        `,
    [includeDeleted ? 1 : 0],
  );

  const total = Number(countRows[0].total);

  // Get ingredient list
  const [rows] = await pool.query(
    `
        SELECT
            i.id,
            i.name,
            i.category_id,
            c.name AS category_name,
            i.quantity,
            i.unit,
            i.minimum_stock,
            i.image,
            i.is_deleted,
            i.created_at,
            i.updated_at
        FROM ingredients i
        INNER JOIN categories c
            ON i.category_id = c.id
        WHERE (? = 1 OR i.is_deleted = FALSE)
        ORDER BY i.created_at DESC, i.id DESC
        LIMIT ? OFFSET ?
        `,
    [includeDeleted ? 1 : 0, limit, offset],
  );

  return {
    data: rows.map((ingredient) => ({
      ...ingredient,
      is_deleted: Boolean(ingredient.is_deleted),
    })),
    meta: buildMeta({ page, limit, total }),
  };
};
export const getById = async (ingredientId, db = pool) => {
  const id = parsePositiveInteger(ingredientId);

  // Validate ingredient ID
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new AppError("Invalid ingredient ID", 400, [
      {
        field: "id",
        message: "ID must be a positive integer",
      },
    ]);
  }

  // Find ingredient by ID
  const [rows] = await db.query(
    `
        SELECT
            i.id,
            i.name,
            i.category_id,
            c.name AS category_name,
            i.quantity,
            i.unit,
            i.minimum_stock,
            i.image,
            i.is_deleted,
            i.created_at,
            i.updated_at
        FROM ingredients i
        INNER JOIN categories c
            ON i.category_id = c.id
        WHERE i.id = ?
            AND i.is_deleted = FALSE
        `,
    [id],
  );

  // Handle ingredient not found
  if (rows.length === 0) {
    throw new AppError("Ingredient not found", 404);
  }

  return {
    ...rows[0],
    is_deleted: Boolean(rows[0].is_deleted),
  };
};
const isValidDecimal = (value) => {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 99999999.99 &&
    /^\d+(\.\d{1,2})?$/.test(String(value))
  );
};

const validateCreateInput = (body) => {
  const errors = [];

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError("Invalid request body", 400, [
      {
        field: "body",
        message: "Request body must be an object",
      },
    ]);
  }

  const { name, category_id, quantity, unit, minimum_stock } = body;

  // Validate name
  if (
    typeof name !== "string" ||
    name.trim().length === 0 ||
    name.trim().length > 150
  ) {
    errors.push({
      field: "name",
      message: "Name is required and must not exceed 150 characters",
    });
  }

  // Validate category ID
  if (
    !Number.isSafeInteger(category_id) ||
    category_id < 1 ||
    category_id > 2147483647
  ) {
    errors.push({
      field: "category_id",
      message: "Category ID must be a positive integer",
    });
  }

  // Validate quantity
  if (!isValidDecimal(quantity)) {
    errors.push({
      field: "quantity",
      message:
        "Quantity must be a non-negative number with up to 2 decimal places",
    });
  }

  // Validate unit
  if (
    typeof unit !== "string" ||
    unit.trim().length === 0 ||
    unit.trim().length > 20
  ) {
    errors.push({
      field: "unit",
      message: "Unit is required and must not exceed 20 characters",
    });
  }

  // Validate minimum stock
  if (!isValidDecimal(minimum_stock)) {
    errors.push({
      field: "minimum_stock",
      message:
        "Minimum stock must be a non-negative number with up to 2 decimal places",
    });
  }

  if (errors.length > 0) {
    throw new AppError("Invalid ingredient data", 400, errors);
  }

  return {
    name: name.trim(),
    category_id,
    quantity,
    unit: unit.trim(),
    minimum_stock,
  };
};
// Validate authenticated user ID
const validateUserId = (userId) => {
  if (!Number.isSafeInteger(userId) || userId < 1) {
    throw new AppError("Unauthorized", 401);
  }
};

// Execute ingredient creation within a DB transaction
const runCreateTransaction = async (userId, operation) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Check user exists
    const [users] = await connection.query(
      "SELECT id FROM users WHERE id = ? FOR SHARE",
      [userId],
    );

    if (users.length === 0) {
      throw new AppError("Unauthorized", 401);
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

// Insert one ingredient within an existing transaction
const createOne = async (connection, ingredient, userId) => {
  // Check category exists
  const [categories] = await connection.query(
    "SELECT id FROM categories WHERE id = ? FOR SHARE",
    [ingredient.category_id],
  );

  if (categories.length === 0) {
    throw new AppError("Invalid ingredient data", 400, [
      {
        field: "category_id",
        message: "Category does not exist",
      },
    ]);
  }

  // Create ingredient
  const [result] = await connection.query(
    `
        INSERT INTO ingredients (
            name,
            category_id,
            quantity,
            unit,
            minimum_stock
        )
        VALUES (?, ?, ?, ?, ?)
        `,
    [
      ingredient.name,
      ingredient.category_id,
      ingredient.quantity,
      ingredient.unit,
      ingredient.minimum_stock,
    ],
  );

  const ingredientId = result.insertId;

  // Record initial stock when quantity is positive
  if (ingredient.quantity > 0) {
    await connection.query(
      `
            INSERT INTO stock_transactions (
                ingredient_id,
                user_id,
                type,
                quantity,
                note
            )
            VALUES (?, ?, ?, ?, ?)
            `,
      [ingredientId, userId, "IN", ingredient.quantity, "Initial stock"],
    );
  }

  return getById(String(ingredientId), connection);
};

// Create a single ingredient
export const create = async (body, userId) => {
  validateUserId(userId);

  const ingredient = validateCreateInput(body);

  return runCreateTransaction(userId, (connection) =>
    createOne(connection, ingredient, userId),
  );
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
          item.field === "body"
            ? `ingredients[${index}]`
            : `ingredients[${index}].${item.field}`,
      })),
    );
  }

  return error;
};

// Create multiple ingredients in one transaction
export const createBulk = async (body, userId) => {
  validateUserId(userId);

  // Validate bulk request body
  if (
    !body ||
    !Array.isArray(body.ingredients) ||
    body.ingredients.length === 0 ||
    body.ingredients.length > 100
  ) {
    throw new AppError("Invalid bulk ingredient data", 400, [
      {
        field: "ingredients",
        message: "Ingredients must contain between 1 and 100 items",
      },
    ]);
  }

  // Validate all ingredients before inserting
  const ingredients = body.ingredients.map((item, index) => {
    try {
      return validateCreateInput(item);
    } catch (error) {
      throw addErrorIndex(error, index);
    }
  });

  // Create all ingredients atomically
  return runCreateTransaction(userId, async (connection) => {
    const createdIngredients = [];

    for (let i = 0; i < ingredients.length; i++) {
      try {
        const createdIngredient = await createOne(
          connection,
          ingredients[i],
          userId,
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
  const ingredient = await getById(ingredientId);

  const [transactions] = await pool.query(
    `
        SELECT
            st.id,
            st.ingredient_id,
            st.user_id,
            u.name AS user_name,
            st.type,
            st.quantity,
            st.note,
            st.image,
            st.created_at
        FROM stock_transactions st
        INNER JOIN users u
            ON st.user_id = u.id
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
