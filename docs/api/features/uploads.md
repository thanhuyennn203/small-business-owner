# Image Upload

Shared rules (envelope, status codes, naming) are in [conventions.md](../conventions.md). This file only adds the rules of this feature.

Images are uploaded in **two steps**. First the client uploads the file to `POST /api/uploads` and gets a `url`. Then it sends that `url` in the `image` field of the normal JSON endpoint (profile, category, ingredient, stock transaction). Only the upload endpoint uses `multipart/form-data`; every other endpoint stays JSON.

## Where images are used

| `purpose` | Used for | Saved in column | Folder | Max size |
| :---- | :---- | :---- | :---- | :---- |
| `user` | Profile photo (`PUT /api/auth/me`) | `users.image` | `uploads/users/` | 2 MB |
| `category` | Category image (`POST` / `PUT /api/categories`) | `categories.image` | `uploads/categories/` | 2 MB |
| `ingredient` | Ingredient image (`POST` / `PUT /api/ingredients`) | `ingredients.image` | `uploads/ingredients/` | 2 MB |
| `transaction` | Proof photo of a stock record, e.g. delivery receipt or spoiled goods (`POST /api/stock-transactions`, `POST /api/stock-counts`) | `stock_transactions.image` | `uploads/transactions/` | 5 MB |

Allowed file types for all purposes: JPG, PNG and WebP.

## Required changes to other docs (same PR)

- `schema.sql`, table `users`: add `phone varchar(10) NULL` and `image varchar(255) NULL`. The `image` columns of `categories`, `ingredients` and `stock_transactions` already exist.
- `conventions.md` §1 (multipart exception), §6 (image rules), §7 (new endpoint and the `image` field in the endpoints above), §8.
- `auth.md`, `categories.md`, `ingredients.md`, `stock-transactions.md`: add the optional `image` field to the bodies and responses.
- `seed.sql`: `image` stays `NULL` unless the seed also adds sample files to `uploads/`.
- `.gitignore`: ignore the `uploads/` folder content (keep an empty `.gitkeep`).

## Endpoints

| Method | Path | Auth | Purpose |
| :---- | :---- | :---- | :---- |
| POST | `/api/uploads` | Required | Upload one image and get its URL |

Request: `multipart/form-data` with two fields.

| Field | Type | Meaning |
| :---- | :---- | :---- |
| `purpose` | text | `user`, `category`, `ingredient` or `transaction` |
| `file` | file | The image. Exactly one file |

Successful response → `201`

```json
{
  "success": true,
  "message": "Image uploaded",
  "data": { "url": "/uploads/transactions/3f2c1a9e-8b7d-4c1e-9a52-6d0e4b7f1c20.jpg" }
}
```

The `url` is a path on the backend server, **not** under `/api`. The FE shows an image with the server origin plus the path (e.g. `http://localhost:5000/uploads/...`), so it needs an env value for the server origin (for example `VITE_UPLOAD_BASE_URL`, default `http://localhost:5000`).

Error example (file too large) → `400`

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "file", "message": "File is too large (max 2 MB)" }]
}
```

## Business rules

### Upload

1. The upload endpoint only stores the file. It does not change any record. The image is linked to a record when the client sends the `url` in the `image` field of that record's endpoint.
2. The file type is checked from the **file content** (signature bytes), not from the file name or the `Content-Type` sent by the client. Only JPG, PNG and WebP pass.
3. The server picks the file name and extension: `<uuid>.<ext>`, where `ext` is `jpg`, `png` or `webp` from the detected type. The original file name is never used.
4. The size limit depends on `purpose` (table above). Nothing is kept in the `uploads/` folder when the request fails.
5. `user_id` comes from the JWT. The file is not linked to the user, only the folder and the name are stored.
6. The response `url` has the form `/uploads/<folder>/<uuid>.<ext>`.

### Using the URL in other endpoints

1. The field is called `image` in every endpoint: `PUT /api/auth/me`, `POST` and `PUT /api/categories`, `POST` and `PUT /api/ingredients`, and each item of `POST /api/stock-transactions` and `POST /api/stock-counts`.
2. The server accepts only a URL that (a) matches `/uploads/<folder>/<uuid>.<jpg|png|webp>`, (b) has the folder of that endpoint's purpose (a `category` image cannot be used as an ingredient image), and (c) points to a file that exists. Anything else (external link, other folder, missing file) returns `400`, `Invalid image`, with the field path (e.g. `items[1].image`).
3. One URL belongs to one record. A URL already saved on another record returns `400`, `Image is already in use`. The same URL twice in one batch request also returns `400`.
4. `image` is optional everywhere. `null` or a missing value means no image on create.
5. On `PUT` (profile, category, ingredient): a missing `image` keeps the current image, `null` removes it, and a new URL replaces it. This is the exception to "PUT replaces all fields", so a form that does not touch the image cannot erase it by mistake.
6. When an image is replaced or removed, the old file is deleted **after** the database update succeeds. If the request fails, the old file stays. If the delete itself fails, the error is logged and the request still succeeds.
7. For `stock_transactions`, `image` is saved only when the row is created. It cannot be changed or removed later (the table is append-only), and the file is never deleted, even when the ingredient is soft-deleted.
8. Soft-deleted categories and ingredients keep their images.

### Serving files

1. The backend serves `uploads/` as static files at `/uploads/...`, without a token, so `<img src>` works. Names are random UUIDs, so they cannot be guessed. If the proof photos must be private, this rule changes to an authenticated download endpoint.
2. Static responses send `X-Content-Type-Options: nosniff`.
3. The `uploads/` folder must be kept between deploys (a volume in Docker) and is not committed to git.
4. Files that were uploaded but never linked to a record stay on disk. There is no cleanup job in v1.

## Validation

| Field | Rule | Error message |
| :---- | :---- | :---- |
| `purpose` | Required, one of `user`, `category`, `ingredient`, `transaction` | Purpose is invalid |
| `file` | Required, exactly one file | File is required / Only one file is allowed |
| `file` (type) | JPG, PNG or WebP, by file content | Only JPG, PNG or WebP images are allowed |
| `file` (size) | `user`, `category`, `ingredient`: max 2 MB. `transaction`: max 5 MB | File is too large (max 2 MB) / File is too large (max 5 MB) |
| `image` (in other endpoints) | `null`, or a valid URL from this endpoint with the right folder, existing file, not used by another record | Invalid image / Image is already in use |

Errors use `400` with `errors[]`. A missing or invalid token returns `401`, before the file is read.

## Edge cases

- Request is `application/json` or has no `file` part → `400`, `File is required`.
- Two files in one request → `400`, `Only one file is allowed`.
- A text file renamed to `.jpg`, or an SVG or GIF → `400`, `Only JPG, PNG or WebP images are allowed`.
- Exactly 2 MB (or 5 MB for `transaction`) is allowed; 1 byte more is not.
- The client sends `image` with an external URL (`https://...`) or `../` in the path → `400`, `Invalid image`.
- A `transaction` image is sent in the `image` field of an ingredient → `400`, `Invalid image` (wrong folder).
- A stock batch with 3 items where the second `image` is invalid → `400`, nothing is saved (all or nothing, see stock-transactions.md). The uploaded files stay on disk.
- Replacing a profile photo twice quickly: each request deletes only the file it replaced.
- The user uploads a file and leaves the form without saving → the file stays on disk, no record changes.

## Test cases

Upload:
- Upload a 1 MB JPG with `purpose: user` → `201`, `url` starts with `/uploads/users/`, the file exists and opens.
- Same for PNG and WebP, and for each of the 4 purposes (folder matches the purpose).
- A 5 MB image with `purpose: transaction` → `201`. The same file with `purpose: ingredient` → `400`, `File is too large (max 2 MB)`.
- A `.jpg` that is really a text file, an SVG, a GIF and a PDF → `400`. No file is left in `uploads/`.
- A file with a name like `../../x.jpg` or with spaces and Unicode → `201`, the saved name is a UUID.
- Missing `file`, missing `purpose`, unknown `purpose` → `400` with the field error. Both problems together return both errors.
- Missing or invalid token → `401`.

Linking:
- `PUT /api/auth/me` with the uploaded user `url` → `200`, `GET /api/auth/me` returns it, also after reload, and the file is served at that path.
- `PUT /api/auth/me` without `image` → the image does not change. With `image: null` → image is `null` and the old file is deleted.
- Replace a category image with a new URL → the new file is used and the old file is deleted. If the request fails validation, the old file stays.
- `POST /api/ingredients` with a valid ingredient `url` → the image is returned in the list and the details.
- Use a category URL for an ingredient, an external link, a deleted file, or a URL already used by another record → `400`.
- `POST /api/stock-transactions` with 2 items, one with a transaction `url` → one row has `image`, the other `null`; `GET /api/stock-transactions` returns both.
- The second item has an invalid `image` → `400` with `items[1].image`, nothing is saved.
- Try to change the `image` of an existing stock transaction → there is no endpoint for it (append-only).
- Soft-delete an ingredient with an image → its image file is still served and its history still shows the transaction images.