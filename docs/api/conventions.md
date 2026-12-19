# API Conventions

Shared rules for every endpoint in **Small Business Owner**. Feature-specific business rules live in `docs/api/features/<feature>.md`. Read both before starting a feature.

> Changes to this file need a PR into `develop` approved by the leader (see [CONTRIBUTING](../CONTRIBUTING.md) §9).

**Related docs:** [README](../README.md) (setup) · [CONTRIBUTING](../CONTRIBUTING.md) (workflow) · [Frontend guide](../frontend/frontend-guide.md) (how the frontend uses this API)

---

## 1. Basics

| Item | Rule |
| :---- | :---- |
| Base URL | `http://localhost:5000/api` |
| Format | JSON only. Request header `Content-Type: application/json` |
| Auth | `Authorization: Bearer <jwt>` on every endpoint except `POST /api/auth/register` and `POST /api/auth/login` |
| Resource names | Plural, lowercase, kebab-case nouns: `/api/ingredients`, `/api/stock-transactions` |
| Verbs | `GET` read · `POST` create · `PUT` full update · `PATCH` partial update or action · `DELETE` remove |
| Naming in JSON | `snake_case`, same as DB columns (`category_id`, `minimum_stock`, `created_at`). `meta` keys are `camelCase` |
| Dates | ISO 8601 UTC string, e.g. `2026-12-17T08:30:00.000Z` |
| Decimals | Return `quantity` and `minimum_stock` as JSON **numbers**, not strings (set `decimalNumbers: true` in the `mysql2` pool) |
| IDs | Integer, in the URL: `/api/ingredients/12` |

## 2. Response envelope

Every response uses this shape.

**Success**

```json
{
  "success": true,
  "message": "Success",
  "data": {},
  "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 }
}
```

- `data` is an object (single item) or an array (list). Use `null` when there is nothing to return.
- `meta` is only present on paginated lists.

**Error**

```json
{
  "success": false,
  "message": "Cannot delete category because it still contains ingredients",
  "errors": [{ "field": "name", "message": "Category name already exists" }]
}
```

- `message` is human-readable English and safe to show to the user.
- `errors` is optional. Use it for field-level validation problems.
- Never return stack traces or SQL errors to the client.

## 3. HTTP status codes

| Code | Use for |
| :---- | :---- |
| `200` | Successful `GET`, `PUT`, `PATCH`, `DELETE` |
| `201` | Successful `POST` that creates a resource |
| `400` | Validation error, bad input, business rule broken (e.g. stock `OUT` greater than current quantity) |
| `401` | Missing, invalid, or expired token; wrong email or password |
| `404` | Resource not found |
| `409` | Conflict: duplicate unique value (email, category name) or blocked delete (category still has ingredients) |
| `500` | Unexpected server error |

## 4. Pagination, search, filter

- Query params: `page` (default `1`), `limit` (default `10`, max `100`).
- Search: `search=<keyword>`, case-insensitive, matches `name`.
- Filters use the column name: `category_id`, `ingredient_id`, `type`, `reason`, `status`.
- Date range: `from` and `to`, format `YYYY-MM-DD`, both inclusive.
- Sort: newest first (`created_at` desc) by default. Optional `sort` and `order` (`asc` or `desc`) are only supported where a feature doc lists the allowed `sort` values (v1: `GET /api/stock-transactions`). Backend whitelists the sort columns. An unknown value returns `400`.
- An empty result is `200` with `data: []`, never `404`.

## 5. Stock status (FE and BE use the same rule)

| Status | Rule |
| :---- | :---- |
| `out_of_stock` | `quantity <= 0` |
| `low_stock` | `quantity > 0` and `quantity <= minimum_stock` |
| `in_stock` | `quantity > minimum_stock` |

`GET /api/ingredients?status=` accepts these three values.

## 6. Data rules

- `ingredients` use **soft delete** (`is_deleted`). Lists hide deleted rows unless `include_deleted=true`.
- `quantity` is **never** edited through `PUT /api/ingredients/:id`. Change it only with a stock transaction, so the history stays correct.
- `stock_transactions` are append-only: no update, no delete.
- `stock_transactions.type` is `IN`, `OUT` or `COUNT`.
- For `IN` and `OUT`, `quantity` is always `> 0` and the direction comes from `type`. For `COUNT`, `quantity` is the counted amount (`>= 0`), not the change.
- `quantity_before` and `quantity_after` are set by the server. The client never sends them. `difference = quantity_after - quantity_before` is calculated, not stored.
- `reason` is a fixed code and `note` is free text. Allowed reasons per type are in the feature doc.
- A stock transaction runs in **one DB transaction**: lock the ingredient row, check stock, update `ingredients.quantity`, insert the log with `quantity_before` and `quantity_after`. Roll back on any error. A request can hold many items (max 100); all items run in one DB transaction, all or nothing.
- Business rules of stock `IN`, `OUT` and `COUNT`: [`features/stock-transactions.md`](features/stock-transactions.md).
- `categories` cannot be deleted while ingredients still use them (`409`).

## 7. Endpoints

| Group | Endpoint | Query / Body | Notes |
| :---- | :---- | :---- | :---- |
| Auth | `POST /api/auth/register` | `{ name, email, password }` | `409` if email exists; hash with bcrypt |
| | `POST /api/auth/login` | `{ email, password }` | Returns `{ token, user: { id, name, email } }` |
| | `GET /api/auth/me` | — | Current user |
| Categories | `GET /api/categories` | — | Includes `ingredient_count` |
| | `POST /api/categories` | `{ name, description? }` | `409` if name exists |
| | `PUT /api/categories/:id` | `{ name, description? }` | |
| | `DELETE /api/categories/:id` | — | `409` if still used |
| Ingredients | `GET /api/ingredients` | `search, category_id, status, include_deleted, page, limit` | Returns `category_name` |
| | `GET /api/ingredients/:id` | — | |
| | `POST /api/ingredients` | `{ name, category_id, quantity, unit, minimum_stock }` | If `quantity > 0`, also log an initial `IN` with `reason` `purchase` |
| | `PUT /api/ingredients/:id` | `{ name, category_id, unit, minimum_stock }` | No `quantity` |
| | `DELETE /api/ingredients/:id` | — | Soft delete |
| | `PATCH /api/ingredients/:id/restore` | — | Restore |
| Stock | `GET /api/stock-transactions` | `ingredient_id, type, reason, from, to, sort, order, page, limit` | Returns `ingredient_name`, `unit`, `user_name`, `reason`, `quantity_before`, `quantity_after`, `difference` |
| | `POST /api/stock-transactions` | `{ type, items: [{ ingredient_id, quantity, reason, note }] }` | `type`: `IN` or `OUT` only; many items per request; `400` if any `OUT` is more than stock |
| | `POST /api/stock-counts` | `{ items: [{ ingredient_id, counted_quantity, reason, note }] }` | Daily count; many items per request; one `COUNT` row per item; all or nothing |
| Dashboard | `GET /api/dashboard/summary` | — | KPI cards, low/out-of-stock list, recent activities, chart data |

## 8. Backend implementation rules

- Layers: `routes` → `controllers` → `services`. Controllers only read the request and send the response. SQL and business logic live in services.
- Plain SQL with `mysql2`, **always parameterized** (`?` placeholders). Never build SQL by string concatenation.
- Throw `AppError(message, statusCode)` from services. Only `error.middleware.js` builds error responses.
- Wrap async controllers so errors reach the error middleware.
- Validate input at the start of the service or in `validate.middleware.js`. Return `400` with `errors[]`.
- Never log or return passwords or `JWT_SECRET`.

## 9. Feature business rules template

Copy this into `docs/api/features/<feature>.md` before coding a feature.

```md
# <Feature name>

## Endpoints
(link to rows in conventions.md §7, or list new ones)

## Business rules
1. ...

## Validation
| Field | Rule | Error message |

## Edge cases
- ...

## Test cases
- ...
```