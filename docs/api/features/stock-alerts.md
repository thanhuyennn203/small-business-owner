# Stock Alerts

Shared rules (envelope, status codes, naming) are in [conventions.md](../conventions.md). Related: [dashboard.md](dashboard.md), [ingredients.md](ingredients.md), [stock-transactions.md](stock-transactions.md).

## Endpoints

All endpoints need `Authorization: Bearer <jwt>` (`401` if missing, invalid, or expired).

| Endpoint                       | Query                                                   | Notes                                                                                                                                                  |
| :----------------------------- | :------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/stock-alerts`        | `page` (default `1`), `limit` (default `10`, max `100`) | Paginated list of active `out_of_stock` and `low_stock` ingredients, plus global counts (`total`, `out_of_stock`, `low_stock`) across all pages        |
| `GET /api/stock-alerts/export` | None; ignores `page` and `limit` if supplied            | Downloads every active `out_of_stock` and `low_stock` ingredient as `.xlsx`, in stock-alert order; 5,000-row maximum. Rules: [Excel export](export.md) |

## Business rules

1. Only active ingredients (`is_deleted = false`) are evaluated. Soft-deleted ingredients are excluded from `items` and all three counts.
2. Stock status rules follow [conventions.md §5](../conventions.md):
   - `out_of_stock`: `quantity <= 0`
   - `low_stock`: `quantity > 0` and `quantity <= minimum_stock`
   - `in_stock` (`quantity > minimum_stock`) ingredients are excluded.
3. Summary counts (`total`, `out_of_stock`, `low_stock`) always cover **all matching active ingredients across all pages** (`total = out_of_stock + low_stock`), not only the current page.
4. Sorting is applied **before** pagination in the following order:
   1. `out_of_stock` items first, then `low_stock` items;
   2. `quantity / minimum_stock` ascending (`0` when `minimum_stock <= 0` to avoid division by zero and `NULL` ordering);
   3. `name` ascending (A to Z);
   4. `id` ascending (deterministic tie-breaker when names and ratios match).
5. Pagination supports `page` (default `1`) and `limit` (default `10`, max `100`), returning `meta: { page, limit, total, totalPages }` where `totalPages = Math.ceil(total / limit)` (`0` when `total = 0`).
6. Each item in `data.items` returns `ingredient_id`, `ingredient_code`, `ingredient_name`, `quantity`, `minimum_stock`, `unit`, and `status`. Both `quantity` and `minimum_stock` are JSON numbers.
7. When no active ingredient is low or out of stock, the endpoint returns `200` with zero counts (`total: 0`, `out_of_stock: 0`, `low_stock: 0`), `items: []`, and `meta.totalPages: 0`.
8. The underlying query (`queryStockAlerts`) is shared with the `restock` list in `GET /api/dashboard/summary` (`page = 1`, `limit = 5`).

## Responses

`GET /api/stock-alerts?page=1&limit=10` → `200`

```json
{
  "success": true,
  "message": "Success",
  "data": {
    "total": 7,
    "out_of_stock": 2,
    "low_stock": 5,
    "items": [
      {
        "ingredient_id": 9,
        "ingredient_code": "TEA-003-000009",
        "ingredient_name": "Black Tea Leaves",
        "quantity": 0,
        "minimum_stock": 0,
        "unit": "kg",
        "status": "out_of_stock"
      },
      {
        "ingredient_id": 11,
        "ingredient_code": "SYR-004-000011",
        "ingredient_name": "Caramel Sauce",
        "quantity": 1,
        "minimum_stock": 4,
        "unit": "bottles",
        "status": "low_stock"
      }
    ]
  },
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 7,
    "totalPages": 1
  }
}
```

No alerts → `200`

```json
{
  "success": true,
  "message": "Success",
  "data": {
    "total": 0,
    "out_of_stock": 0,
    "low_stock": 0,
    "items": []
  },
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 0,
    "totalPages": 0
  }
}
```

Invalid pagination query → `400`

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "page",
      "message": "Page must be a positive integer"
    }
  ]
}
```

Missing or invalid token → `401`

```json
{
  "success": false,
  "message": "Unauthorized"
}
```

## Validation

| Field           | Rule                                          | Error message                                           |
| :-------------- | :-------------------------------------------- | :------------------------------------------------------ |
| `page` (query)  | Optional, positive integer (default `1`)      | `Page must be a positive integer` / `Page is too large` |
| `limit` (query) | Optional, integer `1` to `100` (default `10`) | `Limit must be an integer between 1 and 100`            |

Validation errors return `400` with `errors[]` (conventions §2).

## Edge cases

- No active alert ingredients → `200` with `total: 0`, `out_of_stock: 0`, `low_stock: 0`, `items: []`, and `meta.totalPages: 0`.
- `page > totalPages` (out-of-range page) → `200` with `items: []`, while `total`, `out_of_stock`, and `low_stock` still reflect all pages.
- `quantity = 0` and `minimum_stock = 0` → `out_of_stock`; sort ratio is treated as `0` (no division by zero) and ties break by `name` A to Z.
- `quantity > 0` and `minimum_stock = 0` → `in_stock` (excluded from alerts).
- `quantity = minimum_stock` with `quantity > 0` → `low_stock` (`ratio = 1`).
- Multiple `low_stock` items sharing the same `quantity / minimum_stock` ratio (e.g. `3 / 6` and `5 / 10`) → sorted alphabetically by `name`, then by `id` ascending.
- Soft-deleted ingredient (whose `quantity` was reset to `0` on deletion) → excluded from `items` and not counted in `out_of_stock`.
- Restored ingredient (`is_deleted = false`, `quantity = 0`) → immediately appears in `out_of_stock` until restocked above `minimum_stock`.

## Test cases

- `GET /api/stock-alerts` with default params returns `200`, `page: 1`, `limit: 10`, `total = out_of_stock + low_stock`, and items with the 7 required fields.
- `out_of_stock` items always appear before `low_stock` items; within `low_stock`, items sort by `quantity / minimum_stock` ascending, then `name` A to Z.
- An active ingredient with `quantity = 0` and `minimum_stock = 0` returns `status: "out_of_stock"` without division-by-zero errors and sorts alphabetically among `quantity = 0` items.
- An active ingredient with `quantity = minimum_stock` (`> 0`) is included as `low_stock`; an ingredient with `quantity > minimum_stock` is excluded.
- Soft-deleted ingredients (`is_deleted = true`) are excluded from `items` and all counts.
- Paginated requests (`?page=1&limit=2`, `?page=2&limit=2`) slice `items` without overlap while returning identical global `total`, `out_of_stock`, and `low_stock` counts.
- Out-of-range `page` returns `200` with `items: []` and intact global counts.
- Empty alert state returns `200` with `total: 0`, `out_of_stock: 0`, `low_stock: 0`, `items: []`, and `meta.totalPages: 0`.
- Invalid `page` (`0`, `-1`, `abc`) or `limit` (`0`, `101`, `abc`) returns `400` with field-level `errors[]`.
- Missing, invalid, or expired JWT returns `401` in standard error format.
- `queryStockAlerts({ page: 1, limit: 5 })` returns top 5 restock items and total count for `GET /api/dashboard/summary`.
