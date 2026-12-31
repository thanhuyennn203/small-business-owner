import pool from '../config/db.js';
import AppError from '../utils/AppError.js';
import { randomBytes } from 'node:crypto';
import { deleteOldImage, validateImageUrl } from './upload.service.js';
import { withImageMutation } from '../utils/image-cleanup-lock.js';

// ingredient_count counts ACTIVE ingredients only (doc rule 8)
const LIST_SQL = `
  SELECT c.id, c.code, c.name, c.description, c.image, c.is_deleted,
         c.created_at, c.updated_at,
         COUNT(i.id) AS ingredient_count
  FROM categories c
  LEFT JOIN ingredients i ON i.category_id = c.id AND i.is_deleted = false
  WHERE c.is_deleted = ?`;

const toCategory = (row) => ({
  ...row,
  ingredient_count: Number(row.ingredient_count),
  is_deleted: Boolean(row.is_deleted),
});

// Code prefix: first 3 letters of the name (accents removed), or CAT
const buildPrefix = (name) => {
  const letters = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^A-Za-z]/g, '')
    .slice(0, 3)
    .toUpperCase();
  return letters || 'CAT';
};

export const getAll = async ({
  isDeleted = false,
  page = 1,
  limit = 6,
} = {}) => {
  const offset = (page - 1) * limit;

  const [[{ total }]] = await pool.query(
    'SELECT COUNT(*) AS total FROM categories WHERE is_deleted = ?',
    [isDeleted],
  );

  const [rows] = await pool.query(
    `${LIST_SQL} GROUP BY c.id ORDER BY c.name ASC, c.id ASC LIMIT ? OFFSET ?`,
    [isDeleted, limit, offset],
  );

  return {
    items: rows.map(toCategory),
    total: Number(total),
  };
};

export const getById = async (id, db = pool) => {
  // Detail also works for deleted categories, so there is no is_deleted filter here
  const [found] = await db.query(
    `SELECT c.id, c.code, c.name, c.description, c.image, c.is_deleted,
          c.created_at, c.updated_at,
          COUNT(i.id) AS ingredient_count
   FROM categories c
   LEFT JOIN ingredients i ON i.category_id = c.id AND i.is_deleted = false
   WHERE c.id = ?
   GROUP BY c.id`,
    [id],
  );
  if (!found[0]) throw new AppError('Category not found', 404);

  const [ingredients] = await db.query(
    `SELECT id, code, name, quantity, unit, minimum_stock, image
     FROM ingredients
     WHERE category_id = ? AND is_deleted = false
     ORDER BY name ASC`,
    [id],
  );
  return { ...toCategory(found[0]), ingredients };
};

const createInternal = async ({ name, description, image }) => {
  await validateImageUrl(image, 'category');
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // code is NOT NULL + UNIQUE and needs the id, so insert with a temporary code first
    const [result] = await conn.query(
      'INSERT INTO categories (code, name, description, image) VALUES (?, ?, ?, ?)',
      [
        `TMP-${randomBytes(8).toString('hex')}`,
        name,
        description,
        image ?? null,
      ],
    );
    const code = `${buildPrefix(name)}-${String(result.insertId).padStart(3, '0')}`;

    // updated_at = created_at keeps both equal for a brand new row
    await conn.query(
      'UPDATE categories SET code = ?, updated_at = created_at WHERE id = ?',
      [code, result.insertId],
    );
    const [[row]] = await conn.query(
      'SELECT created_at, updated_at FROM categories WHERE id = ?',
      [result.insertId],
    );

    await conn.commit();
    return {
      id: result.insertId,
      code,
      name,
      description,
      image: image ?? null,
      is_deleted: false,
      ingredient_count: 0,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};

const updateInternal = async (id, { name, description, image }) => {
  await validateImageUrl(image, 'category');

  const conn = await pool.getConnection();
  let oldImage;
  let updated;

  try {
    await conn.beginTransaction();

    // Lock the category before updating
    const [rows] = await conn.query(
      'SELECT id, is_deleted, image FROM categories WHERE id = ? FOR UPDATE',
      [id],
    );

    if (!rows[0]) throw new AppError('Category not found', 404);
    if (rows[0].is_deleted) {
      throw new AppError('Category is deleted', 400);
    }

    oldImage = rows[0].image;

    // Update allowed fields only; code never changes
    await conn.query(
      `UPDATE categories
       SET name = ?, description = ?, image = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [name, description, image === undefined ? oldImage : image, id],
    );

    updated = await getById(id, conn);

    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }

  await deleteOldImage(oldImage, image, 'category');

  return updated;
};

export const remove = async (id, userId) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Lock order: category first, then its active ingredients by ascending id
    const [cats] = await conn.query(
      'SELECT id, code, is_deleted FROM categories WHERE id = ? FOR UPDATE',
      [id],
    );
    // Unknown or already deleted -> 404 (doc)
    if (!cats[0] || cats[0].is_deleted) {
      throw new AppError('Category not found', 404);
    }

    const [ingredients] = await conn.query(
      `SELECT id, quantity FROM ingredients
       WHERE category_id = ? AND is_deleted = false
       ORDER BY id FOR UPDATE`,
      [id],
    );

    for (const ing of ingredients) {
      const quantity = Number(ing.quantity);

      // Clear remaining stock with a 'deleted' OUT transaction when stock > 0
      if (quantity > 0) {
        await conn.query(
          `INSERT INTO stock_transactions
             (ingredient_id, user_id, type, quantity, quantity_before, quantity_after, reason, note)
           VALUES (?, ?, 'OUT', ?, ?, 0, 'deleted', ?)`,
          [
            ing.id,
            userId,
            quantity,
            quantity,
            `Deleted with category ${cats[0].code}`,
          ],
        );
      }

      // Soft-delete active ingredient and record SBO-41 deletion metadata
      await conn.query(
        `UPDATE ingredients
         SET last_quantity = ?,
             deleted_at = CURRENT_TIMESTAMP,
             deleted_by = ?,
             quantity = 0,
             is_deleted = true,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [quantity, userId, ing.id],
      );
    }

    await conn.query(
      `UPDATE categories
       SET is_deleted = true, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [id],
    );

    await conn.commit();
    return { id, deleted_ingredients: ingredients.length };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};

export const restore = async (id) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Lock the category row so only one concurrent restore request can succeed
    const [rows] = await conn.query(
      'SELECT id, is_deleted FROM categories WHERE id = ? FOR UPDATE',
      [id],
    );
    if (!rows[0]) throw new AppError('Category not found', 404);
    if (!rows[0].is_deleted) {
      throw new AppError('Category is not deleted', 400);
    }

    // Restores the category only, NOT its soft-deleted ingredients
    await conn.query(
      `UPDATE categories
       SET is_deleted = false, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [id],
    );

    // Read restored details inside the same transaction before releasing the row lock
    const restored = await getById(id, conn);
    await conn.commit();
    return restored;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};
export const create = withImageMutation(createInternal);
export const update = withImageMutation(updateInternal);
