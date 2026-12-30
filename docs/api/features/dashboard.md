# Dashboard

Shared rules (envelope, status codes, naming) are in [conventions.md](../conventions.md). Related: [ingredients.md](ingredients.md), [stock-transactions.md](stock-transactions.md).

## Endpoints

All need `Authorization: Bearer <jwt>`. Base URL: `http://localhost:5000/api`.

### Load the screen

| Method | Full URL | Used by |
| :---- | :---- | :---- |
| `GET` | `http://localhost:5000/api/dashboard/summary` | All widgets except the chart. No query params |
| `GET` | `http://localhost:5000/api/dashboard/stock-movement` | Stock IN vs OUT chart. No query params |
| `GET` | `http://localhost:5000/api/stock-alerts` | Alert badge and alert pop-up. Query: `page`, `limit` |

### User actions on the screen

| UI action | API call after the action |
| :---- | :---- |
| View inventory | `GET http://localhost:5000/api/ingredients?page=1&limit=10` |
| View all | Open the stock alert pop-up (`GET http://localhost:5000/api/stock-alerts?page=1&limit=10`); no page change |
| Stock IN (row button), open form | `GET http://localhost:5000/api/ingredients/{id}` |
| Stock IN, submit | `POST http://localhost:5000/api/stock-transactions` with `type: "IN"`, then reload the summary |
| View history | `GET http://localhost:5000/api/stock-transactions?page=1&limit=10` |
| Close alert banner (×) | None (frontend state only) |

## Widget mapping

| Widget | Response field |
| :---- | :---- |
| Alert banner | `restock.total`, `restock.items` |
| Total Active Items | `kpis.total_active`, `kpis.category_count` |
| Low Stock | `kpis.low_stock` |
| Out of Stock | `kpis.out_of_stock` |
| Transactions Last 7 Days | `kpis.transactions_7d`, `kpis.in_7d`, `kpis.out_7d` |
| Stock IN vs OUT | `data` of `stock-movement` |
| Stock status donut | `kpis.in_stock`, `kpis.low_stock`, `kpis.out_of_stock` |
| Low Stock Priority | `restock.items` |
| Recent Activities | `recent_activities` |

## Business rules

1. Only active (not deleted) ingredients are counted. Status follows conventions §5.
2. `category_count` is the number of distinct categories that have at least one active ingredient.
3. "Last 7 days" ("Transactions Last 7 Days") means today plus the 6 previous days, in Vietnam time (UTC+7). `created_at` is stored and returned in UTC.
4. Transaction KPIs and the chart count **rows**, not quantities, because units differ.
5. They include `IN` and `OUT` only. `COUNT` rows and `reason = deleted` rows are excluded.
6. `stock-movement` always returns 7 items, oldest first. Days without transactions have `0`.
7. `restock.total` = `low_stock` + `out_of_stock`.
8. `restock.items` has at most 5 rows: `out_of_stock` first, then `quantity / minimum_stock` ascending, then `name` ascending.
9. `recent_activities` has at most 6 rows (`IN`, `OUT`, no `deleted`), newest first. History of soft-deleted ingredients is included.

## Frontend rules

- Banner: list out-of-stock and low-stock names from `restock.items`. If `total > items.length`, add "and N more". Hide the banner when `total = 0`.
- Ring percentages: Total = 100%; Low and Out = count / `total_active`; Transactions = `in_7d / transactions_7d` (IN share). Show 0% when the divisor is 0.
- Recent activity subtitle: `note · by user_name`. If `note` is null, show `by user_name`.
- Time: `HH:mm` for today, `Yesterday`, otherwise the date.
- Handle loading, empty, error and success states.

## Response

`200`

```json
{
  "success": true,
  "message": "Success",
  "data": {
    "kpis": {
      "total_active": 14,
      "category_count": 5,
      "in_stock": 7,
      "low_stock": 5,
      "out_of_stock": 2,
      "transactions_7d": 38,
      "in_7d": 24,
      "out_7d": 14
    },
    "restock": {
      "total": 7,
      "items": [
        {
          "ingredient_id": 6,
          "ingredient_code": "DAI-003-000006",
          "ingredient_name": "Fresh Milk",
          "quantity": 0,
          "minimum_stock": 10,
          "unit": "liters",
          "status": "out_of_stock"
        }
      ]
    },
    "recent_activities": [
      {
        "transaction_id": 120,
        "ingredient_id": 6,
        "ingredient_name": "Fresh Milk",
        "type": "OUT",
        "quantity": 4,
        "unit": "liters",
        "note": "Morning shift",
        "user_name": "Linh Tran",
        "created_at": "2026-12-17T03:42:00.000Z"
      }
    ]
  }
}
```

Arrays `restock.items` and `recent_activities` are shortened in this example.

## Stock movement response

`GET /api/dashboard/stock-movement` → `200`. Rules 3 to 6 apply. Always returns exactly 7 daily entries (`today - 6 days` through `today` in Vietnam time `UTC+7`, oldest first) with no `meta` field; any query parameters are ignored. Each Vietnam calendar day `D` spans `[D 00:00:00+07:00, D+1 00:00:00+07:00)` (i.e. `[D-1 17:00:00Z, D 17:00:00Z)`), independent of the server or MySQL session time zone. Historical `IN` and non-deleted `OUT` rows of ingredients that were later soft-deleted remain included.

```json
{
  "success": true,
  "message": "Success",
  "data": [
    { "date": "2026-12-11", "in_count": 5, "out_count": 2 },
    { "date": "2026-12-12", "in_count": 4, "out_count": 2 },
    { "date": "2026-12-13", "in_count": 0, "out_count": 0 },
    { "date": "2026-12-14", "in_count": 3, "out_count": 1 },
    { "date": "2026-12-15", "in_count": 2, "out_count": 4 },
    { "date": "2026-12-16", "in_count": 6, "out_count": 3 },
    { "date": "2026-12-17", "in_count": 4, "out_count": 2 }
  ]
}
```

## Stock alerts response

`GET /api/stock-alerts` → `200`. Lists every active ingredient that is low or out of stock, in the order of rule 8, with no 5-row limit. Paginated with `page` (default 1) and `limit` (default 10, max 100); `total`, `out_of_stock` and `low_stock` count all pages, and sorting applies before paging. Share this query with `restock` in the summary.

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
        "ingredient_id": 6,
        "ingredient_code": "DAI-003-000006",
        "ingredient_name": "Fresh Milk",
        "quantity": 0,
        "minimum_stock": 10,
        "unit": "liters",
        "status": "out_of_stock"
      }
    ]
  },
  "meta": { "page": 1, "limit": 10, "total": 7, "totalPages": 1 }
}
```

## Errors

| Case | Status |
| :---- | :---- |
| Missing, invalid or expired token | `401` |
| Unexpected server error | `500` |

## Edge cases

- No ingredients: all KPIs are `0`, `restock.items` is `[]`.
- No transactions: `stock-movement` returns 7 items with `0`, `recent_activities` is `[]`.
- Transactions older than `today - 6 days` (`00:00:00` UTC+7) are excluded from `stock-movement`.
- `minimum_stock = 0` and `quantity = 0`: `out_of_stock` (avoid divide by zero when sorting).

## Test cases

- `total_active` = `in_stock` + `low_stock` + `out_of_stock`.
- `in_7d` equals the sum of `in_count` from `stock-movement`; same for `out_7d`.
- `stock-movement` always returns 7 consecutive `YYYY-MM-DD` entries (oldest first, today in UTC+7 last) with `0` on days without transactions and no `meta`.
- A transaction with decimal quantity (e.g. `2.5` kg) increments `in_count` or `out_count` by `1` (counts rows, not quantities).
- A `COUNT` row or a `deleted` row does not change transaction KPIs or the chart.
- A transaction at `2026-12-16T18:00:00Z` is counted on `2026-12-17`; a transaction before `today - 6 days` (`00:00:00` UTC+7) is excluded.
- A deleted ingredient is not in KPIs or `restock.items`.
- With 7 restock ingredients: `total` is 7, `items` has 5.
- Missing token returns `401`.