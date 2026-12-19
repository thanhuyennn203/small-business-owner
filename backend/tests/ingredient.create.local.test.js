import "dotenv/config";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import pool from "../src/config/db.js";
import {
  create,
  createBulk,
  getWithTransactions,
} from "../src/services/ingredient.service.js";

let userId;
const createdIds = [];

const prefix = `SBO36_TEST_${randomUUID()}`;

const makeBody = (suffix, quantity) => ({
  name: `${prefix}_${suffix}`,
  category_id: 3,
  quantity,
  unit: "kg",
  minimum_stock: 2,
});

// Prepare local test data
before(async () => {
  assert.ok(
    ["localhost", "127.0.0.1"].includes(process.env.DB_HOST),
    "Tests must run on a local database",
  );

  assert.equal(process.env.DB_NAME, "small_business_owner");

  const [users] = await pool.query("SELECT id FROM users WHERE email = ?", [
    "sarah@example.com",
  ]);

  assert.ok(users.length > 0, "Seed user not found");

  userId = users[0].id;
});

// Test 1: Create with zero stock
test("Create ingredient with zero stock", async () => {
  const ingredient = await create(makeBody("zero", 0), userId);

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
test("Create ingredient with initial stock", async () => {
  const ingredient = await create(makeBody("positive", 10), userId);

  createdIds.push(ingredient.id);

  assert.equal(ingredient.quantity, 10);

  const [rows] = await pool.query(
    `SELECT type, quantity, user_id
         FROM stock_transactions
         WHERE ingredient_id = ?`,
    [ingredient.id],
  );

  assert.equal(rows.length, 1);
  assert.equal(rows[0].type, "IN");
  assert.equal(rows[0].quantity, 10);
  assert.equal(rows[0].user_id, userId);
});

// Test 3: Reject negative quantity
test("Reject negative quantity", async () => {
  await assert.rejects(
    () => create(makeBody("negative", -5), userId),
    (error) =>
      error.statusCode === 400 &&
      error.errors?.some((item) => item.field === "quantity"),
  );
});

// Test 4: Reject empty name
test("Reject empty ingredient name", async () => {
  const body = {
    ...makeBody("empty", 10),
    name: "",
  };

  await assert.rejects(
    () => create(body, userId),
    (error) =>
      error.statusCode === 400 &&
      error.errors?.some((item) => item.field === "name"),
  );
});

// Test 5: Reject unauthenticated user
test("Reject unauthenticated user", async () => {
  await assert.rejects(
    () => create(makeBody("unauthorized", 10), undefined),
    (error) => error.statusCode === 401,
  );
});

// Test 6: Reject nonexistent category
test("Reject nonexistent category", async () => {
  const body = {
    ...makeBody("invalid_category", 10),
    category_id: 999999,
  };

  await assert.rejects(
    () => create(body, userId),
    (error) =>
      error.statusCode === 400 &&
      error.errors?.some((item) => item.field === "category_id"),
  );
});

// Test 7: Rollback when stock transaction fails
// Simulate a stock transaction failure
// Restore the original database connection method
// Verify that the ingredient was not persisted
// Clean up if rollback unexpectedly failed
test("Rollback when stock transaction fails", async () => {
  const body = makeBody("rollback", 10);

  const originalGetConnection = pool.getConnection;

  pool.getConnection = async function (...args) {
    const connection = await originalGetConnection.apply(this, args);

    const originalQuery = connection.query.bind(connection);

    connection.query = async (sql, ...params) => {
      if (
        typeof sql === "string" &&
        /INSERT\s+INTO\s+stock_transactions/i.test(sql)
      ) {
        throw new Error("Simulated stock transaction failure");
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

    [rows] = await pool.query("SELECT id FROM ingredients WHERE name = ?", [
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
test("Create multiple ingredients with mixed stock quantities", async () => {
  const body = {
    ingredients: [
      makeBody("bulk_zero", 0),
      makeBody("bulk_positive_1", 10),
      makeBody("bulk_positive_2", 5),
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
      assert.equal(transaction.type, "IN");
      assert.equal(transaction.quantity, ingredient.quantity);
      assert.equal(transaction.user_id, userId);
    }
  }
});

// Test 9: Reject empty bulk ingredient list
test("Reject empty bulk ingredient list", async () => {
  await assert.rejects(
    () => createBulk({ ingredients: [] }, userId),
    (error) =>
      error.statusCode === 400 &&
      error.errors?.some((item) => item.field === "ingredients"),
  );
});

// Test 10: Reject invalid ingredient in bulk request
test("Reject invalid ingredient in bulk request", async () => {
  const body = {
    ingredients: [makeBody("bulk_valid", 10), makeBody("bulk_invalid", -5)],
  };

  await assert.rejects(
    () => createBulk(body, userId),
    (error) =>
      error.statusCode === 400 &&
      error.errors?.some((item) => item.field === "ingredients[1].quantity"),
  );
});

// Test 11: Reject bulk request exceeding maximum limit
test("Reject bulk request exceeding maximum limit", async () => {
  const body = {
    ingredients: Array.from({ length: 101 }, (_, index) =>
      makeBody(`bulk_limit_${index}`, -1),
    ),
  };

  await assert.rejects(
    () => createBulk(body, userId),
    (error) =>
      error.statusCode === 400 &&
      error.errors?.some((item) => item.field === "ingredients"),
  );
});

// Test 12: Rollback entire bulk creation on failure
test("Rollback entire bulk creation on failure", async () => {
  const first = makeBody("bulk_rollback_1", 10);

  const second = {
    ...makeBody("bulk_rollback_2", 5),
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
          (item) => item.field === "ingredients[1].category_id",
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
test("Reject unauthorized bulk creation", async () => {
  const body = {
    ingredients: [makeBody("bulk_unauthorized", 10)],
  };

  await assert.rejects(
    () => createBulk(body, undefined),
    (error) => error.statusCode === 401,
  );
});

// Test 14: Get ingredient without stock transactions
test("Get ingredient without stock transactions", async () => {
  const ingredient = await create(makeBody("no_transactions", 0), userId);

  createdIds.push(ingredient.id);

  const result = await getWithTransactions(String(ingredient.id));

  assert.equal(result.ingredient.id, ingredient.id);
  assert.equal(result.ingredient.quantity, 0);
  assert.deepEqual(result.transactions, []);
});

// Clean up temporary test records
after(async () => {
  try {
    for (const id of createdIds) {
      await pool.query(
        "DELETE FROM stock_transactions WHERE ingredient_id = ?",
        [id],
      );

      await pool.query("DELETE FROM ingredients WHERE id = ?", [id]);
    }
  } finally {
    await pool.end();
  }
});
