import 'dotenv/config';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

import pool from '../src/config/db.js';
import {
  create,
  createBulk,
  getWithTransactions,
} from '../src/services/ingredient.service.js';

let userId;
const createdIds = [];

const prefix = `SBO36_TEST_${randomUUID()}`;

const makeBody = (suffix, quantity) => ({
  name: `${prefix}_${suffix}`,
  category_id: 3,
  quantity,
  unit: 'kg',
  minimum_stock: 2,
});

// Prepare local test data
before(async () => {
  assert.ok(
    ['localhost', '127.0.0.1'].includes(process.env.DB_HOST),
    'Tests must run on a local database',
  );

  // Allow approved local development databases only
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

// Test 1: Create with zero stock
test('Create ingredient with zero stock', async () => {
  const ingredient = await create(makeBody('zero', 0), userId);

  createdIds.push(ingredient.id);

  assert.equal(ingredient.quantity, 0);

  const [rows] = await pool.query(
    `SELECT id FROM stock_transactions
         WHERE ingredient_id = ?`,
    [ingredient.id],
  );

  assert.equal(rows.length, 0);
});

// Test 2: Create with positive stock
test('Create ingredient with initial stock', async () => {
  const ingredient = await create(makeBody('positive', 10), userId);

  createdIds.push(ingredient.id);

  assert.equal(ingredient.quantity, 10);

  const [rows] = await pool.query(
    `SELECT type, quantity, user_id
         FROM stock_transactions
         WHERE ingredient_id = ?`,
    [ingredient.id],
  );

  assert.equal(rows.length, 1);
  assert.equal(rows[0].type, 'IN');
  assert.equal(rows[0].quantity, 10);
  assert.equal(rows[0].user_id, userId);
});

// Test 3: Reject negative quantity
test('Reject negative quantity', async () => {
  await assert.rejects(
    () => create(makeBody('negative', -5), userId),
    (error) =>
      error.statusCode === 400 &&
      error.errors?.some((item) => item.field === 'quantity'),
  );
});

// Test 4: Reject empty name
test('Reject empty ingredient name', async () => {
  const body = {
    ...makeBody('empty', 10),
    name: '',
  };

  await assert.rejects(
    () => create(body, userId),
    (error) =>
      error.statusCode === 400 &&
      error.errors?.some((item) => item.field === 'name'),
  );
});

// Test 5: Reject unauthenticated user
test('Reject unauthenticated user', async () => {
  await assert.rejects(
    () => create(makeBody('unauthorized', 10), undefined),
    (error) => error.statusCode === 401,
  );
});

// Test 6: Reject nonexistent category
test('Reject nonexistent category', async () => {
  const body = {
    ...makeBody('invalid_category', 10),
    category_id: 999999,
  };

  await assert.rejects(
    () => create(body, userId),
    (error) =>
      error.statusCode === 400 &&
      error.errors?.some((item) => item.field === 'category_id'),
  );
});

// Test 7: Rollback when stock transaction fails
// Simulate a stock transaction failure
// Restore the original database connection method
// Verify that the ingredient was not persisted
// Clean up if rollback unexpectedly failed
test('Rollback when stock transaction fails', async () => {
  const body = makeBody('rollback', 10);

  const originalGetConnection = pool.getConnection;

  pool.getConnection = async function (...args) {
    const connection = await originalGetConnection.apply(this, args);

    const originalQuery = connection.query.bind(connection);

    connection.query = async (sql, ...params) => {
      if (
        typeof sql === 'string' &&
        /INSERT\s+INTO\s+stock_transactions/i.test(sql)
      ) {
        throw new Error('Simulated stock transaction failure');
      }

      return originalQuery(sql, ...params);
    };

    return connection;
  };

  let rows;

  try {
    await assert.rejects(
      () => create(body, userId),
      /Simulated stock transaction failure/,
    );
  } finally {
    pool.getConnection = originalGetConnection;

    [rows] = await pool.query('SELECT id FROM ingredients WHERE name = ?', [
      body.name,
    ]);

    // Clean up if rollback unexpectedly failed
    for (const row of rows) {
      createdIds.push(row.id);
    }
  }

  assert.equal(rows.length, 0);
});

// Test 8: Create multiple ingredients with mixed stock quantities
test('Create multiple ingredients with mixed stock quantities', async () => {
  const body = {
    ingredients: [
      makeBody('bulk_zero', 0),
      makeBody('bulk_positive_1', 10),
      makeBody('bulk_positive_2', 5),
    ],
  };

  const ingredients = await createBulk(body, userId);

  createdIds.push(...ingredients.map((item) => item.id));

  assert.equal(ingredients.length, 3);

  const [rows] = await pool.query(
    `SELECT ingredient_id, type, quantity, user_id
         FROM stock_transactions
         WHERE ingredient_id IN (?, ?, ?)`,
    ingredients.map((item) => item.id),
  );

  assert.equal(rows.length, 2);

  for (const ingredient of ingredients) {
    const transaction = rows.find((row) => row.ingredient_id === ingredient.id);

    if (ingredient.quantity === 0) {
      assert.equal(transaction, undefined);
    } else {
      assert.ok(transaction);
      assert.equal(transaction.type, 'IN');
      assert.equal(transaction.quantity, ingredient.quantity);
      assert.equal(transaction.user_id, userId);
    }
  }
});

// Test 9: Reject empty bulk ingredient list
test('Reject empty bulk ingredient list', async () => {
  await assert.rejects(
    () => createBulk({ ingredients: [] }, userId),
    (error) =>
      error.statusCode === 400 &&
      error.errors?.some((item) => item.field === 'ingredients'),
  );
});

// Test 10: Reject invalid ingredient in bulk request
test('Reject invalid ingredient in bulk request', async () => {
  const body = {
    ingredients: [makeBody('bulk_valid', 10), makeBody('bulk_invalid', -5)],
  };

  await assert.rejects(
    () => createBulk(body, userId),
    (error) =>
      error.statusCode === 400 &&
      error.errors?.some((item) => item.field === 'ingredients[1].quantity'),
  );
});

// Test 11: Reject bulk request exceeding maximum limit
test('Reject bulk request exceeding maximum limit', async () => {
  const body = {
    ingredients: Array.from({ length: 101 }, (_, index) =>
      makeBody(`bulk_limit_${index}`, -1),
    ),
  };

  await assert.rejects(
    () => createBulk(body, userId),
    (error) =>
      error.statusCode === 400 &&
      error.errors?.some((item) => item.field === 'ingredients'),
  );
});

// Test 12: Rollback entire bulk creation on failure
test('Rollback entire bulk creation on failure', async () => {
  const first = makeBody('bulk_rollback_1', 10);

  const second = {
    ...makeBody('bulk_rollback_2', 5),
    category_id: 999999,
  };

  const body = {
    ingredients: [first, second],
  };

  let rows;

  try {
    await assert.rejects(
      () => createBulk(body, userId),
      (error) =>
        error.statusCode === 400 &&
        error.errors?.some(
          (item) => item.field === 'ingredients[1].category_id',
        ),
    );
  } finally {
    [rows] = await pool.query(
      `SELECT id FROM ingredients
             WHERE name IN (?, ?)`,
      [first.name, second.name],
    );

    // Clean up if rollback unexpectedly failed
    for (const row of rows) {
      createdIds.push(row.id);
    }
  }

  assert.equal(rows.length, 0);
});

// Test 13: Reject unauthorized bulk creation
test('Reject unauthorized bulk creation', async () => {
  const body = {
    ingredients: [makeBody('bulk_unauthorized', 10)],
  };

  await assert.rejects(
    () => createBulk(body, undefined),
    (error) => error.statusCode === 401,
  );
});

// Test 14: Get ingredient without stock transactions
test('Get ingredient without stock transactions', async () => {
  const ingredient = await create(makeBody('no_transactions', 0), userId);

  createdIds.push(ingredient.id);

  const result = await getWithTransactions(String(ingredient.id));

  assert.equal(result.ingredient.id, ingredient.id);
  assert.equal(result.ingredient.quantity, 0);
  assert.deepEqual(result.transactions, []);
});

// Test 15: Generate ingredient code from category code
test('Generate ingredient code correctly', async () => {
  const ingredient = await create(makeBody('code', 0), userId);

  createdIds.push(ingredient.id);

  const [categories] = await pool.query(
    'SELECT code FROM categories WHERE id = ?',
    [ingredient.category_id],
  );

  const expectedCode = `${categories[0].code}-${String(ingredient.id).padStart(6, '0')}`;

  assert.equal(ingredient.code, expectedCode);
});

// Test 16: Allow duplicate ingredient names
test('Allow duplicate names with distinct IDs and codes', async () => {
  const body = makeBody('duplicate_name', 0);

  const first = await create(body, userId);
  createdIds.push(first.id);

  const second = await create(body, userId);
  createdIds.push(second.id);

  assert.equal(first.name, second.name);
  assert.notEqual(first.id, second.id);
  assert.notEqual(first.code, second.code);
});

// Test 17: Verify all stock statuses
test('Calculate stock status correctly', async () => {
  const cases = [
    { quantity: 0, status: 'out_of_stock' },
    { quantity: 1, status: 'low_stock' },
    { quantity: 2, status: 'low_stock' },
    { quantity: 3, status: 'in_stock' },
  ];

  for (const item of cases) {
    const ingredient = await create(
      makeBody(`status_${item.quantity}`, item.quantity),
      userId,
    );

    createdIds.push(ingredient.id);

    assert.equal(ingredient.status, item.status);
  }
});

// Test 18: Verify initial stock transaction details
test('Record complete initial stock transaction', async () => {
  const ingredient = await create(makeBody('transaction_details', 5.5), userId);

  createdIds.push(ingredient.id);

  const result = await getWithTransactions(String(ingredient.id));

  assert.equal(result.transactions.length, 1);

  const transaction = result.transactions[0];

  assert.equal(transaction.ingredient_id, ingredient.id);
  assert.equal(transaction.ingredient_code, ingredient.code);
  assert.equal(transaction.user_id, userId);
  assert.equal(transaction.type, 'IN');
  assert.equal(transaction.quantity, 5.5);
  assert.equal(transaction.quantity_before, 0);
  assert.equal(transaction.quantity_after, 5.5);
  assert.equal(transaction.difference, 5.5);
  assert.equal(transaction.reason, 'purchase');
  assert.equal(transaction.note, 'Initial stock');
});

// Test 19: Reject more than two decimal places
test('Reject quantity with more than two decimal places', async () => {
  await assert.rejects(
    () => create(makeBody('invalid_decimal', 2.555), userId),
    (error) =>
      error.statusCode === 400 &&
      error.errors?.some((item) => item.field === 'quantity'),
  );
});

// Test 20: Reject deleted category
test('Reject ingredient creation in deleted category', async () => {
  const code = `TST-${randomUUID().slice(0, 12)}`;

  const [result] = await pool.query(
    `INSERT INTO categories (code, name, is_deleted)
     VALUES (?, ?, true)`,
    [code, `${prefix}_deleted_category`],
  );

  const categoryId = result.insertId;

  try {
    await assert.rejects(
      () =>
        create(
          {
            ...makeBody('deleted_category', 5),
            category_id: categoryId,
          },
          userId,
        ),
      (error) =>
        error.statusCode === 400 &&
        error.errors?.some((item) => item.field === 'category_id'),
    );
  } finally {
    const [rows] = await pool.query(
      'SELECT id FROM ingredients WHERE category_id = ?',
      [categoryId],
    );

    for (const row of rows) {
      await pool.query(
        'DELETE FROM stock_transactions WHERE ingredient_id = ?',
        [row.id],
      );

      await pool.query('DELETE FROM ingredients WHERE id = ?', [row.id]);
    }

    await pool.query('DELETE FROM categories WHERE id = ?', [categoryId]);
  }
});

// Test 21: Generate unique codes during bulk creation
test('Generate unique ingredient codes in bulk creation', async () => {
  const body = {
    ingredients: [
      {
        ...makeBody('bulk_same_name', 5),
        category_id: 1,
      },
      {
        ...makeBody('bulk_same_name', 0),
        category_id: 3,
      },
    ],
  };

  const ingredients = await createBulk(body, userId);

  createdIds.push(...ingredients.map((item) => item.id));

  assert.equal(ingredients.length, 2);
  assert.equal(ingredients[0].name, ingredients[1].name);
  assert.notEqual(ingredients[0].id, ingredients[1].id);
  assert.notEqual(ingredients[0].code, ingredients[1].code);

  for (const ingredient of ingredients) {
    const [categories] = await pool.query(
      'SELECT code FROM categories WHERE id = ?',
      [ingredient.category_id],
    );

    const expectedCode = `${categories[0].code}-${String(ingredient.id).padStart(6, '0')}`;

    assert.equal(ingredient.code, expectedCode);
  }
});

// Test 22: Rollback bulk creation on database write failure
test('Rollback entire bulk when second stock transaction fails', async () => {
  const first = makeBody('bulk_db_failure_1', 10);
  const second = makeBody('bulk_db_failure_2', 5);

  const originalGetConnection = pool.getConnection;
  const attemptedIds = [];

  let stockInsertAttempts = 0;
  let rows;

  pool.getConnection = async function (...args) {
    const connection = await originalGetConnection.apply(this, args);

    const originalQuery = connection.query.bind(connection);

    connection.query = async (sql, ...params) => {
      if (
        typeof sql === 'string' &&
        /INSERT\s+INTO\s+stock_transactions/i.test(sql)
      ) {
        stockInsertAttempts++;
        attemptedIds.push(params[0][0]);

        if (stockInsertAttempts === 2) {
          throw new Error('Simulated second stock transaction failure');
        }
      }

      return originalQuery(sql, ...params);
    };

    return connection;
  };

  try {
    await assert.rejects(
      () =>
        createBulk(
          {
            ingredients: [first, second],
          },
          userId,
        ),
      /Simulated second stock transaction failure/,
    );
  } finally {
    pool.getConnection = originalGetConnection;

    [rows] = await pool.query(
      'SELECT id FROM ingredients WHERE name IN (?, ?)',
      [first.name, second.name],
    );

    createdIds.push(...rows.map((row) => row.id));
  }

  assert.equal(stockInsertAttempts, 2);
  assert.equal(rows.length, 0);

  const [transactions] = await pool.query(
    `SELECT id FROM stock_transactions
     WHERE ingredient_id IN (?, ?)`,
    attemptedIds,
  );

  assert.equal(transactions.length, 0);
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
  } finally {
    await pool.end();
  }
});
