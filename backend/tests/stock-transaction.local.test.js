import 'dotenv/config';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

import pool from '../src/config/db.js';
import { create, getById, remove } from '../src/services/ingredient.service.js';
import {
  createCounts,
  createTransactions,
  getAll,
} from '../src/services/stock-transaction.service.js';

let userId;
let categoryId;
const createdIds = [];
const prefix = `STOCK_TEST_${randomUUID()}`;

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
  const [users] = await pool.query('SELECT id FROM users ORDER BY id ASC LIMIT 1');
  assert.ok(users.length, 'Test user not found');
  userId = users[0].id;
  const [categories] = await pool.query(
    'SELECT id FROM categories WHERE is_deleted = false ORDER BY id ASC LIMIT 1',
  );
  assert.ok(categories.length, 'Active category not found');
  categoryId = categories[0].id;
});

const makeIngredient = async (suffix, quantity = 0) => {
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

test('History filters, date bounds, sorting, pagination and deleted ingredients', async () => {
  const ingredient = await makeIngredient('history_filters', 0);
  const received = await createTransactions(
    {
      type: 'IN',
      items: [{ ingredient_id: ingredient.id, quantity: 5, reason: 'purchase' }],
    },
    userId,
  );
  const used = await createTransactions(
    {
      type: 'OUT',
      items: [{ ingredient_id: ingredient.id, quantity: 1, reason: 'usage' }],
    },
    userId,
  );
  const counted = await createCounts(
    {
      items: [
        {
          ingredient_id: ingredient.id,
          counted_quantity: 4,
          reason: 'correction',
        },
      ],
    },
    userId,
  );

  // Pin two records to opposite ends of one date to cover inclusive bounds.
  await pool.query('UPDATE stock_transactions SET created_at = ? WHERE id = ?', [
    '2025-01-02 00:00:00',
    received[0].transaction_id,
  ]);
  await pool.query('UPDATE stock_transactions SET created_at = ? WHERE id = ?', [
    '2025-01-02 23:59:59',
    used[0].transaction_id,
  ]);
  await pool.query('UPDATE stock_transactions SET created_at = ? WHERE id = ?', [
    '2025-01-03 12:00:00',
    counted[0].transaction_id,
  ]);

  const onDay = await getAll({
    ingredient_id: String(ingredient.id),
    from: '2025-01-02',
    to: '2025-01-02',
    sort: 'created_at',
    order: 'asc',
    page: '1',
    limit: '1',
  });
  assert.equal(onDay.meta.total, 2);
  assert.equal(onDay.meta.totalPages, 2);
  assert.equal(onDay.data.length, 1);
  assert.equal(onDay.data[0].transaction_id, received[0].transaction_id);
  assert.equal(onDay.data[0].difference, 5);
  assert.equal(typeof onDay.data[0].user_name, 'string');
  for (const field of [
    'transaction_id',
    'ingredient_id',
    'ingredient_code',
    'ingredient_name',
    'unit',
    'type',
    'quantity',
    'quantity_before',
    'quantity_after',
    'difference',
    'reason',
    'note',
    'status',
    'created_at',
    'user_name',
  ]) {
    assert.ok(Object.hasOwn(onDay.data[0], field), `Missing history field ${field}`);
  }

  const secondPage = await getAll({
    ingredient_id: String(ingredient.id),
    from: '2025-01-02',
    to: '2025-01-02',
    sort: 'created_at',
    order: 'asc',
    page: '2',
    limit: '1',
  });
  assert.equal(secondPage.data[0].transaction_id, used[0].transaction_id);
  assert.equal(secondPage.meta.page, 2);

  const defaultOrder = await getAll({
    ingredient_id: String(ingredient.id),
    limit: '100',
  });
  assert.deepEqual(
    defaultOrder.data.map((row) => row.transaction_id),
    [
      counted[0].transaction_id,
      used[0].transaction_id,
      received[0].transaction_id,
    ],
  );

  const combined = await getAll({
    ingredient_id: String(ingredient.id),
    type: 'IN',
    reason: 'purchase',
    from: '2025-01-02',
    to: '2025-01-02',
  });
  assert.equal(combined.meta.total, 1);
  assert.equal(combined.data[0].transaction_id, received[0].transaction_id);

  const sortedByName = await getAll({
    ingredient_id: String(ingredient.id),
    sort: 'ingredient_name',
    order: 'desc',
    limit: '100',
  });
  assert.deepEqual(
    sortedByName.data.map((row) => row.transaction_id),
    [
      counted[0].transaction_id,
      used[0].transaction_id,
      received[0].transaction_id,
    ],
  );

  const noMatch = await getAll({ ingredient_id: String(ingredient.id + 1) });
  assert.deepEqual(noMatch.data, []);
  assert.equal(noMatch.meta.total, 0);
  assert.equal(noMatch.meta.totalPages, 0);

  await remove(String(ingredient.id), userId);
  const deletedHistory = await getAll({ ingredient_id: String(ingredient.id) });
  assert.equal(deletedHistory.meta.total, 4);
  assert.equal(deletedHistory.data.some((row) => row.reason === 'deleted'), true);

  const invalidCases = [
    [{ ingredient_id: '-1' }, 'ingredient_id'],
    [{ type: 'INVALID' }, 'type'],
    [{ reason: 'invalid' }, 'reason'],
    [{ from: '2025-02-30' }, 'from'],
    [{ from: '2025-01-03', to: '2025-01-02' }, 'from'],
    [{ sort: 'quantity' }, 'sort'],
    [{ order: 'sideways' }, 'order'],
  ];
  for (const [query, field] of invalidCases) {
    await assert.rejects(
      () => getAll(query),
      (error) =>
        error.statusCode === 400 &&
        error.errors?.some((item) => item.field === field),
    );
  }
});

test('IN, OUT and COUNT update stock and append the correct history', async () => {
  const ingredient = await makeIngredient('lifecycle', 5);
  const received = await createTransactions(
    {
      type: 'IN',
      items: [
        { ingredient_id: ingredient.id, quantity: 2.5, reason: 'purchase' },
      ],
    },
    userId,
  );
  assert.equal(received[0].quantity_before, 5);
  assert.equal(received[0].quantity_after, 7.5);
  assert.equal(received[0].difference, 2.5);

  const used = await createTransactions(
    {
      type: 'OUT',
      items: [{ ingredient_id: ingredient.id, quantity: 1.5, reason: 'usage' }],
    },
    userId,
  );
  assert.equal(used[0].quantity_before, 7.5);
  assert.equal(used[0].quantity_after, 6);
  assert.equal(used[0].difference, -1.5);

  const counted = await createCounts(
    {
      items: [{ ingredient_id: ingredient.id, counted_quantity: 0 }],
    },
    userId,
  );
  assert.equal(counted[0].quantity, 0);
  assert.equal(counted[0].quantity_after, 0);
  assert.equal(counted[0].reason, 'daily_count');
  assert.equal((await getById(String(ingredient.id))).quantity, 0);
});

test('Reject missing reason, invalid type, negative and zero IN/OUT quantities', async () => {
  const ingredient = await makeIngredient('validation', 4);
  const cases = [
    [
      { type: 'IN', items: [{ ingredient_id: ingredient.id, quantity: 1 }] },
      'items[0].reason',
    ],
    [
      {
        type: 'OUT',
        items: [
          { ingredient_id: ingredient.id, quantity: 1, reason: 'purchase' },
        ],
      },
      'items[0].reason',
    ],
    [{ type: 'ADJUST', items: [] }, 'type'],
    [
      {
        type: 'IN',
        items: [
          { ingredient_id: ingredient.id, quantity: -1, reason: 'purchase' },
        ],
      },
      'items[0].quantity',
    ],
    [
      {
        type: 'OUT',
        items: [{ ingredient_id: ingredient.id, quantity: 0, reason: 'usage' }],
      },
      'items[0].quantity',
    ],
    [
      {
        type: 'IN',
        items: [
          { ingredient_id: ingredient.id, quantity: 1.234, reason: 'purchase' },
        ],
      },
      'items[0].quantity',
    ],
  ];
  for (const [body, field] of cases) {
    await assert.rejects(
      () => createTransactions(body, userId),
      (error) =>
        error.statusCode === 400 &&
        error.errors?.some((item) => item.field === field),
    );
  }
});

test('Reject duplicate ingredient IDs and preserve batch order', async () => {
  const first = await makeIngredient('order_a', 1);
  const second = await makeIngredient('order_b', 2);
  await assert.rejects(
    () =>
      createTransactions(
        {
          type: 'IN',
          items: [
            { ingredient_id: first.id, quantity: 1, reason: 'purchase' },
            { ingredient_id: first.id, quantity: 1, reason: 'purchase' },
          ],
        },
        userId,
      ),
    (error) =>
      error.statusCode === 400 &&
      error.errors?.some((item) => item.field === 'items[1].ingredient_id'),
  );

  const result = await createTransactions(
    {
      type: 'IN',
      items: [
        { ingredient_id: second.id, quantity: 1, reason: 'purchase' },
        { ingredient_id: first.id, quantity: 1, reason: 'purchase' },
      ],
    },
    userId,
  );
  assert.deepEqual(
    result.map((item) => item.ingredient_id),
    [second.id, first.id],
  );
});

test('Reject unknown and soft-deleted ingredients without writing transactions', async () => {
  const [maxRows] = await pool.query(
    'SELECT MAX(id) AS max_id FROM ingredients',
  );
  const missingId = Number(maxRows[0].max_id) + 100;
  await assert.rejects(
    () =>
      createTransactions(
        {
          type: 'IN',
          items: [
            { ingredient_id: missingId, quantity: 1, reason: 'purchase' },
          ],
        },
        userId,
      ),
    (error) => error.statusCode === 404,
  );

  const ingredient = await makeIngredient('deleted', 0);
  await pool.query('UPDATE ingredients SET is_deleted = true WHERE id = ?', [
    ingredient.id,
  ]);
  await assert.rejects(
    () =>
      createCounts(
        { items: [{ ingredient_id: ingredient.id, counted_quantity: 5 }] },
        userId,
      ),
    (error) =>
      error.statusCode === 400 && error.message === 'Ingredient is deleted',
  );
  const [rows] = await pool.query(
    'SELECT COUNT(*) AS total FROM stock_transactions WHERE ingredient_id = ?',
    [ingredient.id],
  );
  assert.equal(Number(rows[0].total), 0);
});

test('Reject the complete batch when any OUT is too large', async () => {
  const first = await makeIngredient('out_atomic_a', 5);
  const second = await makeIngredient('out_atomic_b', 1);
  const [beforeRows] = await pool.query(
    'SELECT COUNT(*) AS total FROM stock_transactions WHERE ingredient_id IN (?, ?)',
    [first.id, second.id],
  );
  await assert.rejects(
    () =>
      createTransactions(
        {
          type: 'OUT',
          items: [
            { ingredient_id: first.id, quantity: 1, reason: 'usage' },
            { ingredient_id: second.id, quantity: 2, reason: 'usage' },
          ],
        },
        userId,
      ),
    (error) =>
      error.statusCode === 400 &&
      error.errors?.some((item) => item.field === 'items[1].quantity'),
  );
  assert.equal((await getById(String(first.id))).quantity, 5);
  assert.equal((await getById(String(second.id))).quantity, 1);
  const [afterRows] = await pool.query(
    'SELECT COUNT(*) AS total FROM stock_transactions WHERE ingredient_id IN (?, ?)',
    [first.id, second.id],
  );
  assert.equal(Number(afterRows[0].total), Number(beforeRows[0].total));
});

test('Concurrent OUT requests cannot overspend the same stock', async () => {
  const ingredient = await makeIngredient('concurrent_out', 5);
  const body = {
    type: 'OUT',
    items: [{ ingredient_id: ingredient.id, quantity: 4, reason: 'usage' }],
  };
  const results = await Promise.allSettled([
    createTransactions(body, userId),
    createTransactions(body, userId),
  ]);
  assert.equal(
    results.filter((result) => result.status === 'fulfilled').length,
    1,
  );
  assert.equal(
    results.filter((result) => result.status === 'rejected').length,
    1,
  );
  assert.equal((await getById(String(ingredient.id))).quantity, 1);
});

test('Concurrent batches lock ingredients consistently when item order differs', async () => {
  const first = await makeIngredient('lock_order_a', 0);
  const second = await makeIngredient('lock_order_b', 0);
  const requests = [
    [first.id, second.id],
    [second.id, first.id],
  ].map((ids) =>
    createTransactions(
      {
        type: 'IN',
        items: ids.map((ingredient_id) => ({
          ingredient_id,
          quantity: 1,
          reason: 'purchase',
        })),
      },
      userId,
    ),
  );
  const results = await Promise.allSettled(requests);
  assert.equal(
    results.filter((result) => result.status === 'fulfilled').length,
    2,
  );
  assert.equal((await getById(String(first.id))).quantity, 2);
  assert.equal((await getById(String(second.id))).quantity, 2);
});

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
