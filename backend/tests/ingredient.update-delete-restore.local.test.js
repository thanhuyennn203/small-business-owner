import 'dotenv/config';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

import pool from '../src/config/db.js';

import {
  create,
  update,
  remove,
  restore,
  getAll,
  getById,
  getWithTransactions,
} from '../src/services/ingredient.service.js';

let userId;

const createdIds = [];
const createdCategoryIds = [];

const prefix = `SBO41_TEST_${randomUUID()}`;

// Prepare local test data
before(async () => {
  assert.ok(
    ['localhost', '127.0.0.1'].includes(process.env.DB_HOST),
    'Tests must run on a local database',
  );

  assert.ok(
    ['small_business_owner', 'small_business_owner_sbo36_v2'].includes(
      process.env.DB_NAME,
    ),
    'Tests must run on an approved local database',
  );

  const [databases] = await pool.query('SELECT DATABASE() AS db');

  assert.equal(databases[0].db, process.env.DB_NAME);

  const [users] = await pool.query('SELECT id FROM users WHERE email = ?', [
    'linh@example.com',
  ]);

  assert.ok(users.length > 0, 'Seed user not found');

  userId = users[0].id;
});

// Create a temporary ingredient for testing
const makeIngredient = async (suffix, quantity = 5, categoryId = 1) => {
  const ingredient = await create(
    {
      name: `${prefix}_${suffix}`,
      category_id: categoryId,
      quantity,
      unit: 'kg',
      minimum_stock: 2,
    },
    userId,
  );

  createdIds.push(ingredient.id);

  return ingredient;
};

// Build valid update data
const makeUpdateBody = (ingredient, overrides = {}) => ({
  name: ingredient.name,
  category_id: ingredient.category_id,
  unit: ingredient.unit,
  minimum_stock: ingredient.minimum_stock,
  ...overrides,
});

// Create an isolated category for testing
const makeCategory = async () => {
  const code = `TST-${randomUUID().slice(0, 12)}`;

  const [result] = await pool.query(
    `
      INSERT INTO categories (code, name, is_deleted)
      VALUES (?, ?, false)
    `,
    [code, `${prefix}_category_${randomUUID().slice(0, 8)}`],
  );

  createdCategoryIds.push(result.insertId);

  return result.insertId;
};

// Test 1: Update information and preserve stock and code
test('Update ingredient while preserving stock and code', async () => {
  const ingredient = await makeIngredient('update');

  const beforeHistory = await getWithTransactions(String(ingredient.id));

  const result = await update(
    String(ingredient.id),
    makeUpdateBody(ingredient, {
      name: `${prefix}_updated`,
      category_id: 3,
      unit: 'bags',
      minimum_stock: 6,
      quantity: 999,
      code: 'INVALID-CODE',
    }),
    userId,
  );

  assert.equal(result.name, `${prefix}_updated`);
  assert.equal(result.category_id, 3);
  assert.equal(result.category_name, 'Dairy');
  assert.equal(result.unit, 'bags');
  assert.equal(result.minimum_stock, 6);
  assert.equal(result.quantity, ingredient.quantity);
  assert.equal(result.code, ingredient.code);
  assert.equal(result.status, 'low_stock');

  const afterHistory = await getWithTransactions(String(ingredient.id));

  assert.deepEqual(
    afterHistory.transactions.map((item) => item.id),
    beforeHistory.transactions.map((item) => item.id),
  );
});

// Test 2: Allow duplicate names during update
test('Allow duplicate ingredient names during update', async () => {
  const first = await makeIngredient('duplicate_a');
  const second = await makeIngredient('duplicate_b');

  const result = await update(
    String(second.id),
    makeUpdateBody(second, {
      name: first.name,
    }),
    userId,
  );

  assert.equal(result.name, first.name);
  assert.notEqual(result.id, first.id);
  assert.notEqual(result.code, first.code);
});

// Test 3: Reject invalid update data
test('Reject invalid ingredient update fields', async () => {
  const ingredient = await makeIngredient('invalid_update');

  await assert.rejects(
    () =>
      update(
        String(ingredient.id),
        makeUpdateBody(ingredient, {
          name: '',
          unit: '',
          minimum_stock: -5,
        }),
        userId,
      ),
    (error) =>
      error.statusCode === 400 &&
      ['name', 'unit', 'minimum_stock'].every((field) =>
        error.errors?.some((item) => item.field === field),
      ),
  );
});

// Test 4: Reject creation of invalid category relationship
test('Reject update to nonexistent category', async () => {
  const ingredient = await makeIngredient('invalid_category');

  await assert.rejects(
    () =>
      update(
        String(ingredient.id),
        makeUpdateBody(ingredient, {
          category_id: 999999,
        }),
        userId,
      ),
    (error) => error.statusCode === 400,
  );
});

// Test 5: Reject update to deleted category
test('Reject update to deleted category', async () => {
  const ingredient = await makeIngredient('deleted_category');

  const categoryId = await makeCategory();

  await pool.query('UPDATE categories SET is_deleted = true WHERE id = ?', [
    categoryId,
  ]);

  await assert.rejects(
    () =>
      update(
        String(ingredient.id),
        makeUpdateBody(ingredient, {
          category_id: categoryId,
        }),
        userId,
      ),
    (error) =>
      error.statusCode === 400 && error.message === 'Category is deleted',
  );
});

// Test 6: Reject update of deleted ingredient
test('Reject update of a deleted ingredient', async () => {
  const ingredient = await makeIngredient('deleted_update');

  await remove(String(ingredient.id), userId);

  await assert.rejects(
    () => update(String(ingredient.id), makeUpdateBody(ingredient), userId),
    (error) =>
      error.statusCode === 400 && error.message === 'Ingredient is deleted',
  );
});

// Test 7: Soft delete ingredient with stock
test('Soft delete ingredient and record OUT transaction', async () => {
  const ingredient = await makeIngredient('delete_positive');

  const result = await remove(String(ingredient.id), userId);

  assert.equal(result.id, ingredient.id);

  const history = await getWithTransactions(String(ingredient.id));

  assert.equal(history.ingredient.is_deleted, true);
  assert.equal(history.ingredient.quantity, 0);
  assert.equal(history.ingredient.code, ingredient.code);
  assert.equal(history.ingredient.status, 'out_of_stock');
  assert.equal(history.transactions.length, 2);

  const transaction = history.transactions[0];

  assert.equal(transaction.type, 'OUT');
  assert.equal(transaction.quantity, 5);
  assert.equal(transaction.quantity_before, 5);
  assert.equal(transaction.quantity_after, 0);
  assert.equal(transaction.difference, -5);
  assert.equal(transaction.reason, 'deleted');
  assert.equal(transaction.note, 'Deleted ingredient');
  assert.equal(transaction.user_id, userId);
});

// Test 8: Delete ingredient with zero stock
test('Soft delete zero-stock ingredient without transaction', async () => {
  const ingredient = await makeIngredient('delete_zero', 0);

  await remove(String(ingredient.id), userId);

  const history = await getWithTransactions(String(ingredient.id));

  assert.equal(history.ingredient.is_deleted, true);
  assert.equal(history.ingredient.quantity, 0);
  assert.equal(history.transactions.length, 0);
  assert.equal(history.ingredient.last_quantity, 0);
  assert.ok(history.ingredient.deleted_at);
  assert.equal(history.ingredient.deleted_by_name, 'Linh Tran');
});

// Test 9: Reject repeated deletion
test('Reject deletion of already-deleted ingredient', async () => {
  const ingredient = await makeIngredient('delete_twice', 0);

  await remove(String(ingredient.id), userId);

  await assert.rejects(
    () => remove(String(ingredient.id), userId),
    (error) => error.statusCode === 404,
  );
});

// Test 10: Restore ingredient without changing stock history
test('Restore ingredient without creating stock transaction', async () => {
  const ingredient = await makeIngredient('restore');

  await remove(String(ingredient.id), userId);

  const before = await getWithTransactions(String(ingredient.id));

  const result = await restore(String(ingredient.id), userId);

  assert.equal(result.is_deleted, false);
  assert.equal(result.quantity, 0);
  assert.equal(result.code, ingredient.code);
  assert.equal(result.status, 'out_of_stock');

  const after = await getWithTransactions(String(ingredient.id));

  assert.deepEqual(
    after.transactions.map((item) => item.id),
    before.transactions.map((item) => item.id),
  );
});

// Test 11: Restore deleted category and only requested ingredient
test('Restore parent category without restoring other ingredients', async () => {
  const categoryId = await makeCategory();

  const first = await makeIngredient('restore_parent_first', 5, categoryId);

  const second = await makeIngredient('restore_parent_second', 0, categoryId);

  // Prepare a deleted category with deleted ingredients
  await remove(String(first.id), userId);
  await remove(String(second.id), userId);

  await pool.query('UPDATE categories SET is_deleted = true WHERE id = ?', [
    categoryId,
  ]);

  // Restore only the first ingredient
  const restored = await restore(String(first.id), userId);

  const [categories] = await pool.query(
    'SELECT is_deleted FROM categories WHERE id = ?',
    [categoryId],
  );

  const other = await getById(String(second.id));

  assert.equal(Boolean(categories[0].is_deleted), false);
  assert.equal(restored.is_deleted, false);
  assert.equal(restored.quantity, 0);
  assert.equal(restored.code, first.code);
  assert.equal(other.is_deleted, true);
});

// Test 12: Reject restore of active ingredient
test('Reject restoration of active ingredient', async () => {
  const ingredient = await makeIngredient('restore_active');

  await assert.rejects(
    () => restore(String(ingredient.id), userId),
    (error) =>
      error.statusCode === 400 && error.message === 'Ingredient is not deleted',
  );
});
// Test 13: Reject invalid ingredient IDs
test('Reject invalid IDs for update, delete and restore', async () => {
  const ingredient = await makeIngredient('invalid_id');

  const body = makeUpdateBody(ingredient);

  await assert.rejects(
    () => update('abc', body, userId),
    (error) => error.statusCode === 400,
  );

  await assert.rejects(
    () => remove('0', userId),
    (error) => error.statusCode === 400,
  );

  await assert.rejects(
    () => restore('-1', userId),
    (error) => error.statusCode === 400,
  );
});

// Test 14: Reject nonexistent ingredient
test('Return 404 for nonexistent ingredient', async () => {
  const ingredient = await makeIngredient('not_found');

  await assert.rejects(
    () => update('999999', makeUpdateBody(ingredient), userId),
    (error) => error.statusCode === 404,
  );

  await assert.rejects(
    () => remove('999999', userId),
    (error) => error.statusCode === 404,
  );

  await assert.rejects(
    () => restore('999999', userId),
    (error) => error.statusCode === 404,
  );
});

// Test 15: Reject missing user authentication
test('Reject unauthorized update, delete and restore', async () => {
  const ingredient = await makeIngredient('unauthorized');

  const id = String(ingredient.id);

  await assert.rejects(
    () => update(id, makeUpdateBody(ingredient), undefined),
    (error) => error.statusCode === 401,
  );

  await assert.rejects(
    () => remove(id, undefined),
    (error) => error.statusCode === 401,
  );

  await assert.rejects(
    () => restore(id, undefined),
    (error) => error.statusCode === 401,
  );
});
// Test 16: Concurrent restore requests
test('Allow only one concurrent restoration to succeed', async () => {
  const ingredient = await makeIngredient('concurrent_restore', 0);

  const id = String(ingredient.id);

  await remove(id, userId);

  const results = await Promise.allSettled([
    restore(id, userId),
    restore(id, userId),
  ]);

  const fulfilled = results.filter((item) => item.status === 'fulfilled');

  const rejected = results.filter((item) => item.status === 'rejected');

  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 1);
  assert.equal(rejected[0].reason.statusCode, 400);

  const result = await getById(id);

  assert.equal(result.is_deleted, false);
  assert.equal(result.quantity, 0);
});

// Test 17: Concurrent delete requests
test('Prevent duplicate OUT transactions during concurrent deletion', async () => {
  const ingredient = await makeIngredient('concurrent_delete', 5);

  const id = String(ingredient.id);

  const results = await Promise.allSettled([
    remove(id, userId),
    remove(id, userId),
  ]);

  const fulfilled = results.filter((item) => item.status === 'fulfilled');

  const rejected = results.filter((item) => item.status === 'rejected');

  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 1);
  assert.equal(rejected[0].reason.statusCode, 404);

  const history = await getWithTransactions(id);

  const outTransactions = history.transactions.filter(
    (item) => item.type === 'OUT',
  );

  assert.equal(outTransactions.length, 1);
  assert.equal(history.ingredient.quantity, 0);
  assert.equal(history.ingredient.is_deleted, true);
});
// Simulate a failed ingredient UPDATE query
const withFailedIngredientUpdate = async (operation) => {
  const originalGetConnection = pool.getConnection;

  pool.getConnection = async function (...args) {
    const connection = await originalGetConnection.apply(this, args);

    const originalQuery = connection.query.bind(connection);

    connection.query = async (sql, ...params) => {
      if (typeof sql === 'string' && /UPDATE\s+ingredients\b/i.test(sql)) {
        throw new Error('Simulated ingredient update failure');
      }

      return originalQuery(sql, ...params);
    };

    return connection;
  };

  try {
    await operation();
  } finally {
    pool.getConnection = originalGetConnection;
  }
};
// Test 18: Rollback OUT transaction if deletion fails
test('Rollback stock transaction when soft deletion fails', async () => {
  const ingredient = await makeIngredient('delete_rollback', 5);

  const id = String(ingredient.id);

  const before = await getWithTransactions(id);

  await withFailedIngredientUpdate(async () => {
    await assert.rejects(
      () => remove(id, userId),
      /Simulated ingredient update failure/,
    );
  });

  const after = await getWithTransactions(id);

  assert.equal(after.ingredient.is_deleted, false);
  assert.equal(after.ingredient.quantity, 5);
  assert.equal(after.ingredient.last_quantity, null);
  assert.equal(after.ingredient.deleted_at, null);
  assert.equal(after.ingredient.deleted_by_name, null);

  assert.deepEqual(
    after.transactions.map((item) => item.id),
    before.transactions.map((item) => item.id),
  );
});

// Test 19: Rollback category restoration if ingredient restore fails
test('Rollback parent category when ingredient restoration fails', async () => {
  const categoryId = await makeCategory();

  const ingredient = await makeIngredient('restore_rollback', 0, categoryId);

  const id = String(ingredient.id);

  await remove(id, userId);

  await pool.query('UPDATE categories SET is_deleted = true WHERE id = ?', [
    categoryId,
  ]);

  await withFailedIngredientUpdate(async () => {
    await assert.rejects(
      () => restore(id, userId),
      /Simulated ingredient update failure/,
    );
  });

  const [categories] = await pool.query(
    'SELECT is_deleted FROM categories WHERE id = ?',
    [categoryId],
  );

  const result = await getById(id);

  assert.equal(Boolean(categories[0].is_deleted), true);
  assert.equal(result.is_deleted, true);
  assert.equal(result.quantity, 0);
});

// Test 20: Verify deletion metadata throughout the ingredient lifecycle
test('Track deletion metadata across delete and restore', async () => {
  const ingredient = await makeIngredient('deletion_metadata', 5);
  const id = String(ingredient.id);

  const [users] = await pool.query('SELECT name FROM users WHERE id = ?', [
    userId,
  ]);

  const userName = users[0].name;

  // New ingredient has no deletion metadata
  assert.equal(ingredient.last_quantity, null);
  assert.equal(ingredient.deleted_at, null);
  assert.equal(ingredient.deleted_by_name, null);

  // Delete with positive stock
  await remove(id, userId);

  const deleted = await getById(id);

  assert.equal(deleted.is_deleted, true);
  assert.equal(deleted.quantity, 0);
  assert.equal(deleted.last_quantity, 5);
  assert.ok(deleted.deleted_at);
  assert.equal(deleted.deleted_by_name, userName);

  // Verify stored user ID
  const [rows] = await pool.query(
    'SELECT deleted_by FROM ingredients WHERE id = ?',
    [ingredient.id],
  );

  assert.equal(rows[0].deleted_by, userId);

  // Verify the Deleted list used by the frontend
  const deletedList = await getAll({
    is_deleted: 'true',
    search: ingredient.code,
  });

  assert.equal(deletedList.data.length, 1);
  assert.equal(deletedList.data[0].id, ingredient.id);
  assert.equal(deletedList.data[0].last_quantity, 5);
  assert.ok(deletedList.data[0].deleted_at);
  assert.equal(deletedList.data[0].deleted_by_name, userName);

  // Verify deleted ingredient is hidden from active list
  const activeList = await getAll({
    search: ingredient.code,
  });

  assert.equal(activeList.data.length, 0);

  // Restore and clear deletion metadata
  const restored = await restore(id, userId);

  assert.equal(restored.is_deleted, false);
  assert.equal(restored.quantity, 0);
  assert.equal(restored.last_quantity, null);
  assert.equal(restored.deleted_at, null);
  assert.equal(restored.deleted_by_name, null);

  // Delete again with zero stock
  await remove(id, userId);

  const deletedAgain = await getById(id);

  assert.equal(deletedAgain.is_deleted, true);
  assert.equal(deletedAgain.last_quantity, 0);
  assert.ok(deletedAgain.deleted_at);
  assert.equal(deletedAgain.deleted_by_name, userName);

  // No additional stock transaction for zero-stock deletion
  const history = await getWithTransactions(id);

  assert.equal(history.transactions.length, 2);

  const outTransactions = history.transactions.filter(
    (item) => item.type === 'OUT',
  );

  assert.equal(outTransactions.length, 1);
});
// Clean up temporary test records
after(async () => {
  try {
    for (const id of createdIds) {
      await pool.query(
        'DELETE FROM stock_transactions WHERE ingredient_id = ?',
        [id],
      );

      await pool.query('DELETE FROM ingredients WHERE id = ?', [id]);
    }

    for (const id of createdCategoryIds) {
      await pool.query('DELETE FROM categories WHERE id = ?', [id]);
    }
  } finally {
    await pool.end();
  }
});
