# Categories – Get list

> Sample following the template in [API conventions](../conventions.md) §9. Other category endpoints (create, update, delete) will be added to this file by the feature owner.

- **Owner:** _(name)_
- **Jira:** SBO-_n_
- **Status:** Draft

## Endpoints

| Method | Path | Auth |
| :---- | :---- | :---- |
| `GET` | `/api/categories` | Required (Bearer JWT) |

## Request

| Query param | Type | Required | Description |
| :---- | :---- | :---- | :---- |
| `search` | string | No | Case-insensitive match on `name` |

No body. No pagination.

## Response `200`

```json
{
  "success": true,
  "message": "Success",
  "data": [
    { "id": 1, "name": "Coffee", "ingredient_count": 5 },
    { "id": 2, "name": "Dairy", "ingredient_count": 0 }
  ]
}
```

Empty result: `data: []`.

## Business rules

1. Any logged-in user can read all categories.
2. Return **all** categories in one response, without `meta`. The list is small and is used for dropdowns and filters.
3. Sort by `name` ascending (an exception to the "newest first" default in conventions §4).
4. `ingredient_count` counts **all** ingredients of the category, including soft-deleted ones. This matches the delete rule: a category cannot be deleted while any ingredient still references it.
5. A category with no ingredients returns `ingredient_count: 0`.
6. `search` is trimmed. An empty or blank `search` is ignored.

## Validation

| Field | Rule | Error |
| :---- | :---- | :---- |
| `search` | String, max 100 characters | `400` "Search keyword is too long" |

Missing or invalid token: `401` "Unauthorized".

## Query (reference)

```sql
SELECT c.id, c.name, COUNT(i.id) AS ingredient_count
FROM categories c
LEFT JOIN ingredients i ON i.category_id = c.id
WHERE (? IS NULL OR c.name LIKE CONCAT('%', ?, '%'))
GROUP BY c.id, c.name
ORDER BY c.name ASC;
```

## Edge cases

- No categories in the database: `200` with `data: []`.
- `search` with `%` or `_`: treat as plain text (escape before using in `LIKE`).
- Category with only soft-deleted ingredients: `ingredient_count` is greater than 0.

## Test cases

| # | Case | Expected |
| :---- | :---- | :---- |
| 1 | Valid token, categories exist | `200`, list sorted by name |
| 2 | Valid token, empty table | `200`, `data: []` |
| 3 | `?search=cof` | Only categories whose name contains "cof" |
| 4 | `?search=` (blank) | Same as no search |
| 5 | Category with 2 active and 1 deleted ingredient | `ingredient_count: 3` |
| 6 | No token | `401` |
| 7 | Search longer than 100 characters | `400` |