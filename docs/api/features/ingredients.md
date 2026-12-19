# Ingredients – View and Add

- **Owner:** Thao Nguyen
- **Jira:** SBO-36
- **Parent Story:** SBO-14
- **Status:** Draft

## Endpoints

| Method | Path                              |
| ------ | --------------------------------- |
| GET    | /api/ingredients                  |
| GET    | /api/ingredients/:id              |
| GET    | /api/ingredients/:id/transactions |
| POST   | /api/ingredients                  |
| POST   | /api/ingredients/bulk             |

All endpoints require JWT authentication.

## Business rules

### View ingredients

1. Return active ingredients by default.
2. Include deleted ingredients when include_deleted=true.
3. Return category_name in the ingredient list.
4. Support pagination with page=1 and limit=10.
5. Maximum pagination limit is 100.
6. Sort ingredients by newest first.
7. Return quantity and minimum_stock as numbers.
8. Provide stock information for low-stock indicators.
9. Get ingredient details by ID.

### View ingredient transaction history

1. Return ingredient information.
2. Return related stock transactions.
3. Sort transactions by newest first.
4. Return an empty transaction list when no history exists.

### Create ingredients

1. Support single and multiple ingredient creation.
2. Category must exist.
3. If quantity > 0, create an initial IN transaction.
4. If quantity = 0, no stock transaction is created.
5. Use the authenticated user ID for stock transactions.
6. Ingredient creation and initial stock recording
   must run in the same DB transaction.
7. Bulk creation must be atomic.
8. Roll back all changes if any operation fails.

## Validation

| Field           | Rule                                       |
| --------------- | ------------------------------------------ |
| id              | Positive integer                           |
| name            | Required, max 150 characters               |
| category_id     | Existing category ID                       |
| quantity        | Non-negative decimal, max 2 decimal places |
| unit            | Required, max 20 characters                |
| minimum_stock   | Non-negative decimal, max 2 decimal places |
| page            | Positive integer                           |
| limit           | Integer between 1 and 100                  |
| include_deleted | Boolean                                    |
| ingredients     | Non-empty array for bulk creation          |

Decimal values must fit DECIMAL(10,2).

## Bulk creation API

POST /api/ingredients/bulk

### Request body

```json
{
  "ingredients": [
    {
      "name": "Chocolate Powder",
      "category_id": 3,
      "quantity": 10,
      "unit": "kg",
      "minimum_stock": 2
    }
  ]
}
```

### Rules

- Accept between 1 and 100 ingredients per request.
- Validate every ingredient before insertion.
- Record initial IN transactions only when quantity > 0.
- Use one database transaction for the entire request.
- Roll back all changes if any operation fails.
- Return 201 with an array of created ingredients.
- Field-level errors identify the invalid item,
  for example: ingredients[1].quantity.

## Ingredient transaction history API

GET /api/ingredients/:id/transactions

### Response structure

- data.ingredient: Ingredient details.
- data.transactions: Related stock transactions.
- Each transaction includes user_name.
- Transactions are sorted by newest first.
- Return an empty array when no transactions exist.
- Return 404 for nonexistent or soft-deleted ingredients.
- Transaction history is currently not paginated.

## Edge cases

- Empty ingredient list returns 200 with data: [].
- Invalid input returns 400.
- Missing or invalid JWT returns 401.
- Nonexistent ingredient returns 404.
- Getting a soft-deleted ingredient by ID returns 404.
- A single ingredient response has no pagination metadata.
- Zero initial stock does not create an IN transaction.
- Roll back bulk creation if any ingredient fails.

## Test cases

- Get active ingredients.
- Get ingredients with pagination.
- Include soft-deleted ingredients.
- Reject invalid query parameters.
- Get ingredient details by ID.
- Get ingredient with transaction history.
- Get ingredient without transactions.
- Handle nonexistent ingredient ID.
- Create one ingredient with zero stock.
- Create one ingredient with positive stock.
- Create multiple ingredients.
- Create multiple ingredients with mixed stock quantities.
- Reject invalid category ID.
- Reject negative quantities.
- Reject an empty bulk request.
- Roll back bulk creation on failure.
- Reject unauthorized requests.

## Out of scope

Update, soft delete and restore are handled under SBO-13.
Quantity must not be updated directly through PUT.
