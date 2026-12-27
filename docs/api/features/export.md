# Excel export

This document defines the Excel export API for ingredients, categories, stock transactions, and the restock list, plus the proposed frontend behavior.

Related rules: [ingredients](ingredients.md), [categories](categories.md), [stock transactions](stock-transactions.md), and [stock alerts](stock-alerts.md).

## Goals

- Let an authenticated user download an `.xlsx` workbook for each supported list.
- Apply the same filters and ordering as the corresponding list screen.
- Export every matching row, across all pages, rather than only the currently visible page.
- Keep the export read-only; it must not change inventory or transaction data.

## Proposed endpoints

All endpoints require `Authorization: Bearer <jwt>` and return an `.xlsx` attachment (`Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`). Invalid query values use the standard `400` error response. Missing or invalid authentication returns `401`.

| Endpoint                             | Query                                                  | Export                                                                                              |
| :----------------------------------- | :----------------------------------------------------- | :-------------------------------------------------------------------------------------------------- |
| `GET /api/ingredients/export`        | `search, category_id, status, is_deleted`              | All matching ingredients, across all pages                                                          |
| `GET /api/categories/export`         | `is_deleted`                                           | All matching categories, across all pages                                                           |
| `GET /api/stock-transactions/export` | `ingredient_id, type, reason, from, to, sort, order`   | All matching stock history rows, across all pages                                                   |
| `GET /api/stock-alerts/export`       | No filters; `page` and `limit` are ignored if supplied | All active ingredients that currently need restocking, in the same order as `GET /api/stock-alerts` |

The export endpoints do not accept `page` or `limit`; if supplied, these two parameters are ignored. Any other unsupported query parameter returns `400` in the standard error format with a clear message naming the unsupported parameter. For example, `type` on the ingredient export and `category` on the category export return `400`. Use `category_id` to filter ingredients by category. Exports return all matching rows up to the maximum row count below and use the same validated filter and sort parameters as their list endpoints.

## Backend rules

1. A shared Excel export service builds the workbook, applies common header and column formatting, and returns a download. Feature-specific code supplies the worksheet name, columns, filename report name, and rows. New exports reuse this service rather than duplicate workbook generation code.
2. List and export endpoints use shared query/filter-building logic, including validation, filter predicates, and ordering. With the same filter and sort parameters, export rows must equal the complete result set represented by the list across all pages. Restock export shares the stock alert query and ordering rules.
3. Maximum export size is **5,000 data rows** per request, excluding the header. More than 5,000 matching rows returns `400` using the standard error format with a clear message. Never return a truncated workbook.
4. If no rows match, return `400` using the standard error format with a clear no-data message. Do not return an empty workbook.
5. On success, set the XLSX content type and `Content-Disposition` filename. The date is the current UTC+7 (`Asia/Ho_Chi_Minh`) date in `YYYY-MM-DD` form. Include the current view and supplied filters in a stable order, using only parameters that affect the exported rows. Use these patterns:
   - Ingredients: `ingredients-<active|deleted>[-search-<safe-value>][-category-<id>][-status-<status>]-YYYY-MM-DD.xlsx`.
   - Categories: `categories-<active|deleted>-YYYY-MM-DD.xlsx`.
   - Stock transactions: `stock-transactions[-ingredient-<id>][-type-<type>][-reason-<reason>][-from-<date>][-to-<date>]-sort-<field>-order-<direction>-YYYY-MM-DD.xlsx`. Effective sort and order are always included, including defaults `created_at` and `desc`.
   - Restock: `restock-YYYY-MM-DD.xlsx`.
     Search filename values are trimmed, lowercased, converted to ASCII letters/digits with other runs replaced by `-`, and truncated to 40 characters. Other filter values are lowercased and sanitized for filenames while preserving `_` and `-`. Omit absent optional filter segments. `page` and `limit` never appear in filenames.
6. All export endpoints require a valid JWT. Authentication failures return `401`; invalid query parameters and other API errors use the standard JSON error format. Do not start a partial file download when an error occurs.
7. Update the Bruno collection with successful filtered exports and error cases for invalid parameters, no matching rows, row limit exceeded, and unauthorized access.
8. CORS must expose the `Content-Disposition` response header so the frontend can read the server-provided filename.
9. Database timestamps and API date/time values remain UTC. Convert dates to UTC+7 only when writing Excel date cells; do not change stored values or API responses.

## Filter and sort behavior

1. Export uses the same filter values currently applied in the UI. If no filters are selected, it exports the full current list (active records by default).
2. Ingredient `is_deleted=true` exports only deleted ingredients; otherwise deleted rows are excluded. Filters `search`, `category_id`, and `status` combine with AND, following [ingredient list rules](ingredients.md).
3. Category `is_deleted=true` exports only deleted categories; otherwise active categories are exported.
4. Stock transaction filters `ingredient_id`, `type`, `reason`, `from`, and `to` combine with AND. Date boundaries are inclusive, following [stock history rules](stock-transactions.md).
5. Ingredient exports use the existing list order (`created_at DESC`, then `id DESC`). Category exports use the existing list order (`name ASC`). These endpoints do not add sort parameters.
6. Stock transaction exports accept the existing `sort` (`created_at` or `ingredient_name`) and `order` (`asc` or `desc`) parameters. Invalid values return `400`. The row `id` is the tie-breaker in the same direction as `order`.
7. Restock export includes only active ingredients with status `out_of_stock` or `low_stock`, following [stock alert rules](stock-alerts.md). Preserve the existing order: out of stock first, then quantity/minimum-stock ratio ascending (treat ratio as `0` when minimum stock is `0`), then ingredient name ascending, then ingredient ID ascending.

## Workbook contents

Each download contains one worksheet, with a readable header row, one record per row, and no UI-only action columns. Counts are integers with integer number format. Quantities are numeric with two decimal places. Date cells are Excel date/time values converted from UTC to UTC+7 and formatted `yyyy-mm-dd hh:mm:ss`. Empty optional values are blank cells. The first version does not include formulas or summary charts.

| Export             | Worksheet            | Proposed columns                                                                                                                                    |
| :----------------- | :------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ingredients        | `Ingredients`        | Code, Name, Category, Quantity, Unit, Minimum Stock, Status, Deleted, Created At, Updated At                                                        |
| Categories         | `Categories`         | Code, Name, Description, Active Ingredient Count, Deleted, Created At, Updated At                                                                   |
| Stock transactions | `Stock Transactions` | Transaction ID, Ingredient Code, Ingredient Name, Type, Quantity, Unit, Quantity Before, Quantity After, Difference, Reason, Note, User, Created At |
| Restock list       | `Restock`            | Ingredient Code, Ingredient Name, Status, Quantity, Minimum Stock, Unit                                                                             |

## Validation

| Field                                                                     | Rule                                                                                      | Error message                                                                    |
| :------------------------------------------------------------------------ | :---------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------- |
| `search` (ingredient query)                                               | Optional string; use the same validation and matching rules as `GET /api/ingredients`     | Same as ingredient list validation                                               |
| `category_id` (ingredient query)                                          | Optional positive integer                                                                 | Same as ingredient list validation                                               |
| `status` (ingredient query)                                               | Optional `in_stock`, `low_stock`, or `out_of_stock`                                       | Same as ingredient list validation                                               |
| `is_deleted` (ingredient/category query)                                  | Optional boolean string `true` or `false`                                                 | Same as the corresponding list validation                                        |
| `ingredient_id` (stock transaction query)                                 | Optional positive integer                                                                 | Same as stock transaction list validation                                        |
| `type`, `reason`, `from`, `to`, `sort`, `order` (stock transaction query) | Same allowed values, formats, and cross-field date rules as `GET /api/stock-transactions` | Same as stock transaction list validation                                        |
| Unsupported query parameter                                               | Reject with `400`; `page` and `limit` are the only ignored parameters                     | `Unsupported query parameter: <name>`                                            |
| Matching row count                                                        | Must be between 1 and 5,000 inclusive                                                     | No matches: `No data to export`; over limit: `Export exceeds the 5000 row limit` |
| Authentication                                                            | Valid JWT required                                                                        | `Unauthorized`                                                                   |

Validation and error responses use the standard JSON error envelope, including when the successful response would be an XLSX file.

## Edge cases

- A filter combination with no matching rows returns `400` and `No data to export`; no workbook download starts.
- Exactly 5,000 matching rows exports successfully. 5,001 matching rows returns `400`; no partial workbook is sent.
- `page` and `limit` do not limit the export. They are ignored when supplied; all matching rows are included, subject to the 5,000-row maximum.
- An unsupported parameter such as `type` on ingredient export or `category` on category export returns `400` and names that parameter.
- A date near UTC midnight is converted to UTC+7 for Excel date cells and filename date selection. API and database timestamps remain UTC.
- A browser can read the filename only when CORS exposes `Content-Disposition`; the header must be present on successful download responses.
- Restock has no matching rows when all active ingredients are in stock; export returns the no-data error, matching the common export rule.
- An error discovered before workbook transmission returns the standard JSON error response, not a partial or corrupt XLSX file.

## Test cases

- Export each of the four reports and verify the exact filename pattern and `Content-Disposition` header.
- Verify the filename date uses UTC+7 when server UTC time falls on the previous calendar date.
- Verify CORS exposes `Content-Disposition` to the frontend.
- Verify ingredient filters and deleted view produce the same ordered rows as the complete ingredient list result.
- Verify category active/deleted exports match the corresponding list and preserve name ascending order.
- Verify stock transaction filters, sort, and order match the full list result.
- Verify restock export includes only active low/out-of-stock ingredients in stock alert order.
- Verify Excel header names, integer number formats for counts, two-decimal formats for quantities, and UTC+7 display for date cells.
- Verify `page` and `limit` are ignored and all matching rows are exported.
- Verify unsupported parameters, invalid filter values, no matches, more than 5,000 matches, and missing/invalid JWT return the expected standard error response and do not download a partial workbook.

Deleted ingredient rows retain their category name and deletion state. Stock transaction exports include system-created `deleted` rows because they are part of the append-only history.

## Frontend behavior

- The Inventory, Categories, Stock History, and Restock list views have an `Export` button. Inventory and Categories export the currently selected Active or Deleted view. Stock History exports using its current ingredient, type, reason, date range, sort, and order filters. Restock exports all current stock alert items in stock alert order.
- All screens use one shared button component and one shared download hook. Screen components call feature hooks; hooks call functions in `src/services/*`. Components do not call the API directly.
- The button is disabled and shows a loading state while its file is being prepared, preventing duplicate clicks.
- Call the export API with Axios `responseType: 'blob'`. On success, read the filename from `Content-Disposition` (exposed by CORS) and download the blob using that name; the frontend does not construct or override the filename.
- On failure, show a clear message and leave the current screen and its data unchanged. This includes no data, row limit exceeded, and server errors.
- When `VITE_USE_MOCK=true`, do not attempt the request. Show a clear `Export is not available in mock mode` message.
- Keep the current search, filters, selected view, and pagination intact after either success or failure.

## Implementation notes

- Use the existing backend `exceljs` dependency to create workbooks and send them as downloads.
- Export routes use the existing list services and fetch every matching page without changing list pagination behavior.
- Extract or reuse shared list query logic so list and export use identical filter predicates, validation, and ordering; export omits pagination only.
- Preserve the existing ingredient and category list ordering; do not add sort parameters to those list or export endpoints. Stock transaction export reuses its list endpoint's existing sort parameters and defaults.
- The shared Excel service enforces the 5,000-row maximum before sending the workbook and builds filenames from the report name and UTC+7 date. CORS configuration exposes `Content-Disposition`.
- Frontend service functions pass the active search and filters and call Axios with `responseType: 'blob'`. They return the binary response plus the server-provided filename from `Content-Disposition`. For non-2xx responses, parse the JSON error body (Axios may expose it as a `Blob`) and show its `message`; do not save an error response as an `.xlsx` file. The shared download hook owns loading, duplicate-click prevention, download handling, and error reporting.
- The shared button and hook must be reusable across all export views. Feature-specific hooks are responsible for calling the appropriate service function.
- The restock list uses a feature hook and service function for `GET /api/stock-alerts/export`, and the same shared export button and download hook.
- In mock mode, the shared flow displays the unavailable message without calling a mock export implementation or the real API.
- Empty-result behavior is a `400` error with a clear message; the frontend displays it without changing the screen.

## Delivery checks

- Run the frontend format, lint, and build checks before opening the PR.
- Attach a screenshot of the export UI to the PR.

## Decisions to confirm in review

- Whether deleted records should be exportable from the Deleted tab (proposed: yes).
- Whether one worksheet per file is sufficient (proposed: yes).
- Whether categories should also export ingredient details as another worksheet (proposed: no; keep category rows summary-level).
