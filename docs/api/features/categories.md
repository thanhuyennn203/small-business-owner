# Categories

Shared rules (envelope, status codes, naming) are in [conventions.md](../conventions.md). This file only adds the rules of this feature.

## Endpoints

All endpoints need `Authorization: Bearer <jwt>` (`401` if missing or invalid).

| Endpoint | Body | Notes |
| :---- | :---- | :---- |
| `GET /api/categories` | — | All categories, with `ingredient_count`. No pagination |
| `POST /api/categories` | `{ name, description }` | `201`. `409` if name exists |
| `PUT /api/categories/:id` | `{ name, description }` | Full update. `404` if not found, `409` if name exists |
| `DELETE /api/categories/:id` | — | Hard delete. `409` if still used |

`image` (column in `schema.sql`) is not part of v1: no endpoint accepts it.

## Business rules

1. A category groups ingredients. Each ingredient belongs to exactly one category.
2. `name` is unique, case-insensitive (`Coffee` and `coffee` are the same). The database column uses the `utf8mb4_unicode_ci` collation, so the unique index already behaves this way.
3. `name` is trimmed before it is checked and saved. Spaces inside the name are kept.
4. `description` is optional. An empty string or a missing value is saved as `NULL`.
5. `PUT` is a full update: a missing `description` sets it to `NULL`. Updating a category with its own current name is allowed.
6. `GET /api/categories` returns every category, sorted by `name` A to Z (the list is small and feeds dropdowns and filters). This is an exception to the "newest first" default in conventions §4.
7. `ingredient_count` counts **active** ingredients only (`is_deleted = false`), the same ingredients the user sees on the inventory list.
8. A category cannot be deleted while **any** ingredient row still uses it, including soft-deleted ones (`ingredients.category_id` has `ON DELETE RESTRICT`, and a restored ingredient needs its category). Response: `409`.
9. Deleting is a hard delete. Categories have no soft delete and no history.
10. Renaming a category changes how every ingredient shows its `category_name` immediately. Ingredients keep the same `category_id`.
11. Duplicate names and blocked deletes are also caught at the database level (unique index, foreign key). If two requests race, the second one still gets `409`, not `500`.

## Responses

Category object: `id`, `name`, `description`, `ingredient_count`.

`GET /api/categories` → `200`

```json
{
  "success": true,
  "message": "Success",
  "data": [
    { "id": 1, "name": "Coffee", "description": "Beans and ground coffee", "ingredient_count": 2 },
    { "id": 2, "name": "Dairy", "description": null, "ingredient_count": 3 }
  ]
}
```

`POST /api/categories` → `201`. A new category has `ingredient_count: 0`.

```json
{
  "success": true,
  "message": "Category created",
  "data": { "id": 7, "name": "Syrup", "description": null, "ingredient_count": 0 }
}
```

`PUT /api/categories/:id` → `200`, message `Category updated`, `data` is the updated category.

`DELETE /api/categories/:id` → `200`

```json
{ "success": true, "message": "Category deleted", "data": null }
```

Error examples:

Duplicate name (`POST`, `PUT`) → `409`

```json
{
  "success": false,
  "message": "Category name already exists",
  "errors": [{ "field": "name", "message": "Category name already exists" }]
}
```

Blocked delete → `409`

```json
{
  "success": false,
  "message": "Cannot delete category because it still contains ingredients"
}
```

## Validation

| Field | Rule | Error message |
| :---- | :---- | :---- |
| `name` | Required, string, 1 to 100 characters after trim | Category name is required / Category name must be at most 100 characters |
| `description` | Optional, string, max 255 characters | Description must be at most 255 characters |
| `:id` | Positive integer | Category id must be an integer |

Validation errors use `400` with `errors[]` (conventions §2). A duplicate name is `409`, not `400`.

## Edge cases

- `name` is only spaces → `400` (empty after trim).
- `name` differs from an existing one only by case (`coffee` vs `Coffee`) → `409`.
- `PUT` with the category's own name and a new `description` → `200`.
- `PUT` or `DELETE` on an unknown `id` → `404`.
- Category has only soft-deleted ingredients: `ingredient_count` is `0`, but `DELETE` still returns `409`.
- Category has no ingredients at all → `DELETE` returns `200`.
- Category is deleted while another request creates an ingredient in it → one of them fails cleanly (`409` or `404`), never `500`.
- No categories yet → `GET` returns `200` with `data: []`.

## Test cases

- `GET` returns all categories sorted by name, each with the right `ingredient_count`.
- `GET` count ignores soft-deleted ingredients: restore one and the count goes up by 1.
- `POST` with a valid name → `201`, `ingredient_count` is `0`, trimmed name saved.
- `POST` with a missing, empty or whitespace-only name → `400`.
- `POST` with a name longer than 100 characters → `400`. `description` longer than 255 → `400`.
- `POST` with an existing name, and with the same name in a different case → `409`.
- `PUT` with a new name → `200`. Ingredients of that category now show the new `category_name`.
- `PUT` with the same name → `200`. `PUT` with another category's name → `409`.
- `PUT` without `description` → `description` becomes `null`.
- `DELETE` on an empty category → `200`, then `GET` no longer lists it.
- `DELETE` on a category with active ingredients → `409`, category still exists.
- `DELETE` on a category with only soft-deleted ingredients → `409`.
- `PUT` and `DELETE` on an unknown `id` → `404`. Non-numeric `:id` → `400`.
- Missing or invalid token on any endpoint → `401`.
- Two parallel `POST` requests with the same new name → one `201`, one `409`.