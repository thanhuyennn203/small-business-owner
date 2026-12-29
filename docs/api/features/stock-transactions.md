# Stock IN / OUT / COUNT

Shared rules (envelope, status codes, naming) are in [conventions.md](../conventions.md). This file only adds the rules of this feature.

## Transaction types

| Type    | Meaning                            | Effect on `ingredients.quantity` | `stock_transactions.quantity`                   |
| :------ | :--------------------------------- | :------------------------------- | :---------------------------------------------- |
| `IN`    | Receive stock                      | `+ quantity`                     | Amount added, `> 0`                             |
| `OUT`   | Usage, spoilage                    | `- quantity`                     | Amount removed, `> 0`                           |
| `COUNT` | Real stock counted at closing time | Set to counted amount            | The **counted amount**, `>= 0` (not the change) |

## Required changes to other docs (same PR)

- `schema.sql`, table `stock_transactions`:
  - `type` is `varchar(5)`, allowed values `IN | OUT | COUNT`.
  - Add `reason varchar(30) NOT NULL`, `quantity_before decimal(10,2) NOT NULL`, `quantity_after decimal(10,2) NOT NULL`.
  - Keep `note` as the optional free-text comment.
- `seed.sql`: fill the 3 new columns for every row and add a few `COUNT` rows. For each ingredient, `quantity_after` of a row must equal `quantity_before` of the next row.
- `conventions.md` §4, §6, §7: `type` and `reason` filters, `COUNT` rules, batch bodies of the two `POST` endpoints.

## Reasons

| Type    | Allowed `reason`                                                                       | Required                  |
| :------ | :------------------------------------------------------------------------------------- | :------------------------ |
| `IN`    | `purchase`, `other`                                                                    | Yes                       |
| `OUT`   | `usage`, `spoiled`, `other` (sent by clients). `deleted` is written only by the server | Yes                       |
| `COUNT` | `daily_count`, `correction`                                                            | No. Default `daily_count` |

`reason` is a fixed code used for filtering and reports. `note` is free text for details (e.g. "Delivery from Supplier A"). When `reason` is `other`, `note` is required.

`deleted` is reserved for the system (see Delete below). Clients cannot send it. Usage reports and restock suggestions must **not** count `deleted` as usage.

## Endpoints

All write endpoints accept **many records in one request** (`items[]`). One record is an array of 1.

| Endpoint                             | Body / Query                                                             | Notes                                                                                                                           |
| :----------------------------------- | :----------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------ |
| `POST /api/stock-transactions`       | `{ type, items: [{ ingredient_id, quantity, reason, note, image? }] }`   | `type`: `IN` or `OUT` only. `COUNT` here returns `400`                                                                          |
| `POST /api/stock-counts`             | `{ items: [{ ingredient_id, counted_quantity, reason, note, image? }] }` | Daily count. One `COUNT` row per item                                                                                           |
| `GET /api/stock-transactions`        | `ingredient_id, type, reason, from, to, sort, order, page, limit`        | History of all 3 types. See History filters and sort                                                                            |
| `GET /api/stock-transactions/export` | `ingredient_id, type, reason, from, to, sort, order`                     | Downloads all matching history rows as `.xlsx`; ignores `page` and `limit`; 5,000-row maximum. Rules: [Excel export](export.md) |

Request example (OUT, 2 records):

```json
{
  "type": "OUT",
  "items": [
    {
      "ingredient_id": 3,
      "quantity": 2.5,
      "reason": "usage"
    },
    {
      "ingredient_id": 7,
      "quantity": 1,
      "reason": "spoiled",
      "note": "Expired",
      "image": "/uploads/transaction/3f2c1a9e-8b7d-4c1e-9a52-6d0e4b7f1c20.jpg"
    }
  ]
}
```

## Business rules

### Batch (IN, OUT and COUNT)

1. One request has one `type` (for `POST /api/stock-transactions`) and 1 to 100 `items`.
2. All items run in **one DB transaction**, all or nothing. If one item is invalid or fails a stock check, nothing is saved.
3. The same `ingredient_id` cannot appear twice in one request.
4. Each item has its own `reason`, `note` and optional `image`, and creates exactly one row.
5. Lock ingredient rows in ascending `ingredient_id` order, whatever the order of `items`, to avoid deadlocks.
6. Validate all items first and return every problem in `errors[]` with the field path `items[<index>].<field>` (index starts at 0). A stock check failure (e.g. `OUT` too large) is reported for the first item that fails.
7. Success returns `201` with one result per item, in the same order as the request. See Responses below for each type.

### Common

1. `quantity_before` and `quantity_after` are set by the server inside the DB transaction. The client can never send them.
2. `quantity_before` is the ingredient quantity read under the row lock. `quantity_after` is the new `ingredients.quantity`. So `ingredients.quantity` always equals the `quantity_after` of its latest row.
3. `difference = quantity_after - quantity_before` is calculated, not stored. It is signed.
4. `user_id` comes from the JWT, never from the body.
5. `stock_transactions` is append-only. To fix a mistake, add a new transaction or a new count.
6. The ingredient must exist and not be soft-deleted.
7. The image URL must be returned by `POST /api/uploads` with purpose `transaction`, and the corresponding file must exist.
8. Omitting `image` or sending `null` stores `NULL`.
9. Invalid URLs, external URLs, mismatched purposes, and missing files return `400` with the corresponding field path, e.g. `items[1].image`.
10. Images are saved only when stock transaction records are created. If any item fails, all database changes in the request are rolled back.

### IN / OUT

1. `IN` adds to `ingredients.quantity`. `OUT` subtracts.
2. `quantity` is a number `> 0` with at most 2 decimals. Direction comes from `type`, never from a negative number.
3. Per item: `SELECT ... FOR UPDATE` → check stock → `UPDATE ingredients.quantity` → `INSERT stock_transactions` with `quantity_before` and `quantity_after`.
4. `OUT` greater than current quantity fails the whole request with `400`. `OUT` down to exactly `0` is allowed. Stock cannot go negative.
5. `reason` must be one of the allowed values for the `type`.

### COUNT

1. The person who closes the shop enters the real quantity of each ingredient (`counted_quantity`).
2. Per item: lock the ingredient row, set `quantity_before` to the current quantity, then set `ingredients.quantity = counted_quantity` (this is also `quantity_after`).
3. Each item inserts one `COUNT` row: `quantity = counted_quantity` (equal to `quantity_after`), `quantity_before`, `quantity_after`.
4. A count with `difference = 0` is still logged. It proves the count was done.

### Delete (written by the server)

1. When an ingredient with `quantity > 0` is soft-deleted (directly, or because its category is deleted), the server inserts one `OUT` row in the same DB transaction: `quantity` = `quantity_before` = the stock at that time, `quantity_after` = 0, `reason` = `deleted`, `note` = `Deleted ingredient` or `Deleted with category <code>`, `user_id` from the JWT.
2. `quantity = 0` writes no row.
3. Restoring an ingredient writes no row. Its quantity stays 0. Put stock back with `IN` or `COUNT`.

### History

1. `GET /api/stock-transactions` returns `IN`, `OUT` and `COUNT` rows, newest first.
2. Each row has the same fields as a result item (see Responses), plus `user_name`.
3. Each transaction returns `image`, or `null` if no image is attached.

### History filters and sort

1. Filters combine with AND: `ingredient_id` (one ingredient), `type` (`IN`, `OUT` or `COUNT`), `reason`, `from` and `to` (`YYYY-MM-DD`, both inclusive, filter on `created_at`).
2. `sort`: `created_at` (default) or `ingredient_name`. `order`: `desc` (default) or `asc`. The row `id` is the tie-breaker, in the same direction as `order`.
3. The backend whitelists the sort columns. It never puts the raw query value into SQL (`ORDER BY` cannot use `?` placeholders).
4. Pagination follows conventions §4 (`page`, `limit`, `meta`). No match returns `200` with `data: []` and `meta.total: 0`.
5. Filtering by an ingredient that is soft-deleted still returns its history. Filtering by an unknown `ingredient_id` returns an empty list, not `404`.

## Responses

Every result item has the same fields for all 3 types:

| Field                                                         | Meaning                                                   |
| :------------------------------------------------------------ | :-------------------------------------------------------- |
| `transaction_id`                                              | ID of the new `stock_transactions` row                    |
| `ingredient_id`, `ingredient_code`, `ingredient_name`, `unit` | The ingredient                                            |
| `type`                                                        | `IN`, `OUT` or `COUNT`                                    |
| `quantity`                                                    | IN/OUT: amount changed (`> 0`). COUNT: the counted amount |
| `quantity_before`, `quantity_after`                           | Stock before and after                                    |
| `difference`                                                  | `quantity_after - quantity_before`, signed                |
| `reason`, `note`                                              | As sent (`note` is `null` if empty)                       |
| `image`                                                       | Uploaded image URL, or `null` if no image is attached     |
| `status`                                                      | Ingredient stock status after the change (conventions §5) |
| `created_at`                                                  | ISO 8601 UTC                                              |

`GET /api/stock-transactions` returns rows with the same fields, plus `user_name`.

### IN

`POST /api/stock-transactions` with `type: "IN"` → `201`

```json
{
  "success": true,
  "message": "Stock IN saved",
  "data": [
    {
      "transaction_id": 81,
      "ingredient_id": 1,
      "ingredient_code": "COF-001-000001",
      "ingredient_name": "Arabica Coffee Beans",
      "unit": "kg",
      "type": "IN",
      "quantity": 10,
      "quantity_before": 22.5,
      "quantity_after": 32.5,
      "difference": 10,
      "reason": "purchase",
      "note": "Delivery from Supplier A",
      "image": null,
      "status": "in_stock",
      "created_at": "2026-12-19T08:30:00.000Z"
    },
    {
      "transaction_id": 82,
      "ingredient_id": 4,
      "ingredient_code": "TEA-002-000004",
      "ingredient_name": "Matcha Powder",
      "unit": "kg",
      "type": "IN",
      "quantity": 2,
      "quantity_before": 0,
      "quantity_after": 2,
      "difference": 2,
      "reason": "purchase",
      "note": null,
      "image": null,
      "status": "in_stock",
      "created_at": "2026-12-19T08:30:00.000Z"
    }
  ]
}
```

Error example (invalid reason for `IN`) → `400`

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "items[0].reason", "message": "Invalid reason for this type" }
  ]
}
```

### OUT

`POST /api/stock-transactions` with `type: "OUT"` → `201`

```json
{
  "success": true,
  "message": "Stock OUT saved",
  "data": [
    {
      "transaction_id": 83,
      "ingredient_id": 6,
      "ingredient_code": "DAI-003-000006",
      "ingredient_name": "Fresh Milk",
      "unit": "liters",
      "type": "OUT",
      "quantity": 4,
      "quantity_before": 13.5,
      "quantity_after": 9.5,
      "difference": -4,
      "reason": "usage",
      "note": null,
      "image": null,
      "status": "low_stock",
      "created_at": "2026-12-19T18:00:00.000Z"
    },
    {
      "transaction_id": 84,
      "ingredient_id": 3,
      "ingredient_code": "TEA-002-000003",
      "ingredient_name": "Black Tea Leaves",
      "unit": "kg",
      "type": "OUT",
      "quantity": 1.8,
      "quantity_before": 1.8,
      "quantity_after": 0,
      "difference": -1.8,
      "reason": "spoiled",
      "note": "Expired",
      "image": null,
      "status": "out_of_stock",
      "created_at": "2026-12-19T18:00:00.000Z"
    }
  ]
}
```

Error example (OUT more than stock, nothing saved) → `400`

```json
{
  "success": false,
  "message": "Not enough stock for Fresh Milk. Available: 13.5 liters",
  "errors": [
    {
      "field": "items[0].quantity",
      "message": "Quantity is more than available stock"
    }
  ]
}
```

### COUNT

`POST /api/stock-counts` → `201`. `quantity` is the counted amount, `difference` shows how much the stock changed.

```json
{
  "success": true,
  "message": "Stock count saved",
  "data": [
    {
      "transaction_id": 85,
      "ingredient_id": 1,
      "ingredient_code": "COF-001-000001",
      "ingredient_name": "Arabica Coffee Beans",
      "unit": "kg",
      "type": "COUNT",
      "quantity": 22.5,
      "quantity_before": 23,
      "quantity_after": 22.5,
      "difference": -0.5,
      "reason": "daily_count",
      "note": null,
      "image": null,
      "status": "in_stock",
      "created_at": "2026-12-19T21:30:00.000Z"
    },
    {
      "transaction_id": 86,
      "ingredient_id": 7,
      "ingredient_code": "DAI-003-000007",
      "ingredient_name": "Condensed Milk",
      "unit": "cans",
      "type": "COUNT",
      "quantity": 3,
      "quantity_before": 3,
      "quantity_after": 3,
      "difference": 0,
      "reason": "daily_count",
      "note": null,
      "image": null,
      "status": "low_stock",
      "created_at": "2026-12-19T21:30:00.000Z"
    }
  ]
}
```

Error example (same ingredient twice) → `400`

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "items[1].ingredient_id",
      "message": "Duplicate ingredient in request"
    }
  ]
}
```

## Validation

| Field                      | Rule                                                                                            | Error message                                            |
| :------------------------- | :---------------------------------------------------------------------------------------------- | :------------------------------------------------------- |
| `type`                     | Required on `POST /api/stock-transactions`, `IN` or `OUT`                                       | Type must be IN or OUT                                   |
| `items`                    | Required, array of 1-100                                                                        | Items must contain 1 to 100 entries                      |
| `items[].ingredient_id`    | Required, integer, unique in the array                                                          | Ingredient is required / Duplicate ingredient in request |
| `items[].quantity`         | IN/OUT: required, number `> 0`, max 2 decimals, max `99999999.99`                               | Quantity must be greater than 0                          |
| `items[].counted_quantity` | COUNT: required, number `>= 0`, max 2 decimals                                                  | Counted quantity must be 0 or greater                    |
| `items[].reason`           | Required for IN/OUT, must match the type (see Reasons). `deleted` is not allowed                | Invalid reason for this type                             |
| `items[].note`             | Optional, max 255 characters. Required when `reason` is `other`                                 | Note is required when reason is other                    |
| `items[].image`            | Optional; `null` or a valid existing upload URL with purpose `transaction` (max 255 characters) | Invalid image                                            |
| `ingredient_id` (query)    | Integer                                                                                         | Ingredient id must be an integer                         |
| `type` (query)             | `IN`, `OUT` or `COUNT`                                                                          | Type must be IN, OUT or COUNT                            |
| `reason` (query)           | One of the reason codes in Reasons                                                              | Invalid reason                                           |
| `from`, `to` (query)       | `YYYY-MM-DD`, valid date, `from` is not after `to`                                              | Invalid date range                                       |
| `sort` (query)             | `created_at` or `ingredient_name`                                                               | Invalid sort field                                       |
| `order` (query)            | `asc` or `desc`                                                                                 | Order must be asc or desc                                |

Errors use `400` with `errors[]`, e.g. `{ "field": "items[1].quantity", "message": "Quantity must be greater than 0" }`.

## Edge cases

- `OUT` more than stock on any item → `400`, `Not enough stock for <ingredient_name>. Available: <quantity> <unit>`. Nothing is saved, including the other items.
- Unknown `ingredient_id` in any item → `404`. Soft-deleted ingredient → `400` `Ingredient is deleted`.
- Two requests touching the same ingredient at the same time → the row lock makes the second wait, then it reads the updated `quantity_before`.
- Two requests with the same ingredients in different order → no deadlock (locks are taken in ascending id order).
- `POST /api/stock-transactions` with `type: "COUNT"` → `400` `Use /api/stock-counts for stock counts`.
- Old single-record body (`{ ingredient_id, quantity, ... }` without `items`) → `400`.
- Client sends `quantity_before`, `quantity_after` or `user_id` → ignored.
- Client sends `reason: deleted` → `400` `Invalid reason for this type`.
- Ingredient with stock is deleted → one `OUT` row with `reason: deleted`, `quantity_after` 0 (see Delete).
- New ingredient created with `quantity > 0` (conventions §7) → initial `IN` row with `reason: purchase`, `quantity_before: 0`, `quantity_after: quantity` (single row, created by the ingredient service).
- `from` / `to` filters on history are inclusive (conventions §4). `from` after `to`, a bad date, or an unknown `sort` / `order` value → `400`.
- An invalid image in any item returns `400` with the corresponding field path. No stock transactions or quantity changes are saved.
- Stock transactions without an image return `image: null`.

## Test cases

Single record (array of 1):

- `IN` 5 on quantity 10, reason `purchase` → quantity 15, row has before 10, after 15.
- `OUT` 3 on quantity 10, reason `usage` → quantity 7, row has before 10, after 7.
- `OUT` 10 on quantity 10 → `201`, quantity 0, `status` `out_of_stock`.
- `OUT` 11 on quantity 10 → `400`, quantity still 10, no row.
- `quantity` = 0, negative or string → `400` with `items[0].quantity`.
- `IN` with reason `usage` → `400`. `OUT` without `reason` → `400`. `reason: other` without `note` → `400`.
- Missing token → `401`. Unknown `ingredient_id` → `404`. Soft-deleted ingredient → `400`.
- Two parallel `OUT` 6 on quantity 10 → one `201`, one `400`, final quantity 4.

Batch:

- `IN` with 3 items → 3 rows, 3 results in request order, each with its own reason.
- `OUT` with 3 items, the third too large → `400`, the first two are rolled back.
- Items with one invalid `quantity` and one invalid `reason` → `400` with both errors in `errors[]`.
- Same `ingredient_id` twice → `400`. `items` empty or more than 100 → `400`.
- Two parallel batches with the same ingredients in opposite order → both finish, no deadlock.
- Count with 3 items: system 12 → counted 10 (`difference` -2), system 5 → counted 8 (+3), system 5 → counted 5 (0). All 3 rows saved.
- Count: counted 0 → `201`, quantity 0, `status` `out_of_stock`.
- Count without `reason` → saved with `daily_count`.
- Count with one invalid item → nothing saved.
- Any ingredient: `quantity_after` of each row equals `quantity_before` of the next row, and the last `quantity_after` equals `ingredients.quantity`.
- `GET /api/stock-transactions?type=COUNT` returns only `COUNT` rows. `?reason=spoiled` returns only rows with that reason.

Delete:

- Delete an ingredient with quantity 5 → one `OUT` row, reason `deleted`, before 5, after 0. `ingredients.quantity` is 0.
- Delete an ingredient with quantity 0 → no row.
- Delete a category with 2 active ingredients (stock 3 and 0) → one `deleted` row, both ingredients deleted.
- `POST /api/stock-transactions` with `reason: deleted` → `400`.
- Restore the ingredient → no new row, quantity still 0.

History query:

- No params → newest first, page 1, 10 rows, all 3 types.
- `?ingredient_id=3` → only rows of ingredient 3. `?type=COUNT` → only `COUNT` rows. Both together → rows matching both.
- `?from=2026-12-10&to=2026-12-10` → only rows created on that day (both ends inclusive).
- `?sort=created_at&order=asc` → oldest first. `?sort=ingredient_name&order=asc` → A to Z; rows of the same ingredient follow the `id` tie-breaker.
- `?sort=quantity` or `?order=up` → `400`. `?from=2026-12-20&to=2026-12-10` → `400`.
- `?ingredient_id=9999` → `200`, `data: []`, `meta.total: 0`.
- A soft-deleted ingredient's history is still returned.

### SBO-81 additional test cases

- Create IN, OUT and COUNT transactions with valid uploaded images.
- Create transactions without an image or with `image: null`.
- Create a batch with both attached and omitted images.
- Reject external URLs, mismatched purposes and missing files with `400`.
- Return the correct field path, e.g. `items[1].image`, for an invalid image.
- Roll back all stock transactions and quantity changes when any item fails.
- Verify stock history returns the correct image URL or `null`.
- Verify previously created transaction images remain unchanged.

### Bruno stock transaction requests

- Run the login request first so Bruno has a `token` variable.
- Run the `stock-transactions` folder in sequence. `00 - Select Test Category` reads an active category from the local API, then `01 - Create Test Ingredient` creates a uniquely named ingredient and stores its generated ID. The POST tests use that ID instead of assuming ingredient IDs such as `1` or `2`.
- `GET Stock History - Prepare Filter Context` reads the test ingredient's history and stores its values for `GET Stock History - Combined Filters`.
- `GET Stock History - Combined Filters` and `GET Stock History - Combined Filters Page 2` verify AND-combined filters, `ingredient_name` sort, the ID tie-breaker and page metadata.
- The invalid-filter, invalid-date-range and unauthorized requests do not depend on fixture contents. The unknown-ingredient requests use the next generated ID after setup, so run them after `01 - Create Test Ingredient`.
- `16 - Clean Up Test Ingredient` soft-deletes the zero-stock test ingredient at the end. Stock history is append-only, so the transaction rows remain in the local database; use a local test database if you want to discard them later.
- The folder no longer assumes fixed category IDs or requires pre-existing transaction rows. It still requires an active category and a working login account.
