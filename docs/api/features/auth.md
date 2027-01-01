# Auth – Register, Login, Profile, and Change Password

Shared rules (envelope, status codes, naming) are in [conventions.md](../conventions.md).

## Endpoints

| Method  | Path                    | Auth       | Purpose                                                             |
| :------ | :---------------------- | :--------- | :------------------------------------------------------------------ |
| `POST`  | `/api/auth/register`    | Public     | Create an account                                                   |
| `POST`  | `/api/auth/login`       | Public     | Verify credentials and issue a JWT                                  |
| `GET`   | `/api/auth/me`          | Bearer JWT | Get current authenticated user profile                              |
| `PUT`   | `/api/auth/me`          | Bearer JWT | Update current user profile (`{ name, phone?, image? }`)            |
| `PATCH` | `/api/auth/me/password` | Bearer JWT | Change current user password (`{ current_password, new_password }`) |

### Register

Request:

```json
{
  "name": "Coffee Owner",
  "email": "owner@example.com",
  "password": "password123"
}
```

Successful response (`201`): `data` contains `{ id, name, email, role }`. Registration does not log the user in and does not return a token; after registration the FE should direct the user to login.

### Login

Request:

```json
{ "email": "owner@example.com", "password": "password123" }
```

Successful response (`200`):

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<jwt>",
    "user": { "id": 1, "name": "Coffee Owner", "email": "owner@example.com" }
  }
}
```

### Get Profile

`GET /api/auth/me` → `200`

```json
{
  "success": true,
  "message": "Success",
  "data": {
    "id": 1,
    "name": "Coffee Owner",
    "email": "owner@example.com",
    "phone": "0901234567",
    "image": null,
    "created_at": "2026-12-20T14:56:33.000Z"
  }
}
```

### Update Profile

Request (`PUT /api/auth/me`):

```json
{
  "name": "Coffee Owner",
  "phone": "0901 234 567",
  "image": "/uploads/users/3f2c1a9e-8b7d-4c1e-9a52-6d0e4b7f1c20.jpg"
}
```

Successful response (`200`):

```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": {
    "id": 1,
    "name": "Coffee Owner",
    "email": "owner@example.com",
    "phone": "0901234567",
    "image": "/uploads/users/3f2c1a9e-8b7d-4c1e-9a52-6d0e4b7f1c20.jpg",
    "created_at": "2026-12-20T14:56:33.000Z"
  }
}
```

### Change Password

Request (`PATCH /api/auth/me/password`):

```json
{
  "current_password": "Password123",
  "new_password": "NewPassword456"
}
```

Successful response (`200`):

```json
{
  "success": true,
  "message": "Password changed successfully",
  "data": null
}
```

Wrong current password (`400`):

```json
{
  "success": false,
  "message": "Current password is incorrect",
  "errors": [
    {
      "field": "current_password",
      "message": "Current password is incorrect"
    }
  ]
}
```

## Business rules

1. Register and login are public; all other endpoints require `Authorization: Bearer <token>`.
2. Email is trimmed and converted to lowercase before it is stored or used to look up an account. Treat email as case-insensitive in FE forms as well.
3. Passwords are hashed with `bcrypt` (`SALT_ROUNDS = 10`). Never store, log, or return a password in any response.
4. The first account created receives the `owner` role; subsequent accounts receive `staff`. The FE v1 does not use roles to gate screens or actions.
5. A successful registration returns the new user (`{ id, name, email, role }`) without a token. The user must log in to obtain a token.
6. A successful login returns a JWT and user profile. The token expires after one day by default (configurable via `JWT_EXPIRES_IN`); there is no refresh-token endpoint.
7. Use the returned token for authenticated requests. The backend validates it and confirms that the associated user still exists on every protected request.
8. Missing, malformed, invalid, expired, or unrecognized-user tokens produce `401`. The FE clears the stored token and redirects to `/login` when an authenticated request receives `401`.
9. Do not reveal whether an email exists during login. Unknown email and incorrect password both return `401` with `Invalid email or password`.
10. Registration with an already-used email returns `409` and a field error for `email`.
11. `GET /api/auth/me` returns `{ id, name, email, phone, image, created_at }` for the user identified by the JWT (`phone` and `image` are `null` if not set). It never returns `password`.
12. `PUT /api/auth/me` updates only the user identified by the JWT (`req.user.id`):
    - `name` is trimmed before validation and saving.
    - `phone` is optional: omitting `phone`, sending `null`, or sending an empty/whitespace-only string sets `phone` to `NULL`; otherwise all whitespace is removed and the remaining string must be 10 digits starting with `0` (saved without spaces).
    - `image` is optional: omitting `image` preserves the current image, sending `null` removes it, and sending a valid upload URL replaces it.
    - The image URL must be returned by `POST /api/uploads` with purpose `user`, and the corresponding file must exist.
    - Invalid URLs, external URLs, mismatched purposes, and missing files return `400` with an `image` field error.
    - When an image is replaced or removed, the old file is deleted only after the database update succeeds and no other record references it. Failed requests preserve the old file.
    - Sending the same image URL preserves the existing file.
    - `email` and any other fields in the request body are ignored.
13. `PATCH /api/auth/me/password` requires both `current_password` and `new_password` (passwords are not trimmed):
    - If `current_password` does not match the user's stored hash, return `400` with a field error on `current_password` (never `401`, so the active session is not mistaken for an expired token).
    - `new_password` must be 8–72 UTF-8 bytes and must differ from `current_password`.
    - The new password is hashed with `bcrypt` and saved; the response is `200` with `data: null`. Afterward, only `new_password` works for `POST /api/auth/login`.

## Validation

| Field                                | Rule                                                                                     | Error message                                                                                                          |
| :----------------------------------- | :--------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------- | --- |
| `name` (register)                    | Required string after trimming; maximum 100 characters                                   | `Name is required (max 100 characters)`                                                                                |
| `email` (register)                   | Required; valid email format; maximum 255 characters; trimmed and lowercased             | `Email is invalid`                                                                                                     |
| `password` (register)                | Required string; 8–72 UTF-8 bytes                                                        | `Password must be 8-72 characters`                                                                                     |
| `email` (login)                      | Required string; trimmed and lowercased                                                  | `Email is required`                                                                                                    |
| `password` (login)                   | Required string                                                                          | `Password is required`                                                                                                 |
| `name` (update profile)              | Required string after trimming; 1–100 characters                                         | `Name is required` / `Name must be at most 100 characters`                                                             |
| `phone` (update profile)             | Optional string or `null`; if non-empty after removing spaces, must match `/^0\d{9}$/`   | `Phone must be 10 digits starting with 0`                                                                              |
| `image` (update profile)             | Optional; `null` or a valid existing upload URL with purpose `user` (max 255 characters) | `Invalid image`                                                                                                        |     |
| `current_password` (change password) | Required string; must match current stored password                                      | `Current password is required` / `Current password is incorrect`                                                       |
| `new_password` (change password)     | Required string; 8–72 UTF-8 bytes; must differ from `current_password`                   | `New password is required` / `New password must be 8-72 characters` / `New password must differ from current password` |

Validation failures return `400`, `message: "Validation failed"` (or `"Current password is incorrect"`), and `errors[]` with `field` and `message`. A malformed JSON body returns `400` with `message: "Invalid JSON body"` and `errors: [{ "field": "body", "message": "Invalid JSON body" }]`.

## Edge cases

- Email matching ignores leading/trailing whitespace and letter case.
- Registering an existing email returns `409`, `message: "Email already exists"`, and an `email` field error.
- Login with an unknown email or wrong password returns the same `401` response.
- Register success does not authenticate the user; send them to the login page.
- `PUT /api/auth/me` with `{ "name": "  Owner  ", "phone": "0901 234 567", "email": "other@example.com" }` saves `name: "Owner"`, `phone: "0901234567"`, and leaves `email` unchanged.
- `PUT /api/auth/me` without `phone` (or with `phone: ""` / `phone: null`) clears `phone` to `null`.
- `PUT /api/auth/me` without `image` preserves the current `image`; sending `image: null` clears `image` to `null`; sending a blank, non-string, or over-255-character `image` returns `400` with an `image` field error.
- `PUT /api/auth/me` with non-string `phone`, hyphens (`090-123-4567`), `+84` prefix, non-zero leading digit (`8490123456`), or length != 10 returns `400` with a `phone` field error.
- `PATCH /api/auth/me/password` with `new_password === current_password` returns `400` with a `new_password` field error before touching the database.
- `PATCH /api/auth/me/password` with wrong `current_password` returns `400` (with `errors: [{ field: "current_password", ... }]`), not `401`.
- Missing or invalid JWT on `GET /api/auth/me`, `PUT /api/auth/me`, or `PATCH /api/auth/me/password` returns `401` even when the request body is empty or invalid.

## Test cases

- Register the first account and confirm `201`, user profile and `role: "owner"`, with no password or token in the response.
- Register a later account and confirm `role: "staff"`.
- Register with missing/blank name, invalid email, too-long name/email, and password below 8 or above 72 bytes; confirm `400` and field errors.
- Register with email casing/whitespace variation and confirm normalized uniqueness; duplicate returns `409`.
- Login with valid credentials and confirm `200`, token and user profile.
- Login with wrong password and unknown email; both return the same `401` message.
- Login with missing email or password; confirm `400` field errors.
- `GET /api/auth/me` returns `200` with `{ id, name, email, phone, image, created_at }` and no `password`.
- `PUT /api/auth/me` trims `name`, strips spaces from `phone`, ignores `email` in the body, and allows clearing `phone` to `null`.
- `PUT /api/auth/me` saves a valid `image` URL, preserves the existing `image` when `image` is omitted, clears `image` when `image: null` is sent, and returns `400` on invalid `image`.
- `PUT /api/auth/me` rejects blank/over-100 `name` and invalid `phone` formats with `400` and field errors.
- `PATCH /api/auth/me/password` rejects missing fields, `new_password` < 8 or > 72 bytes, `new_password === current_password`, and wrong `current_password` with `400` and field errors.
- `PATCH /api/auth/me/password` with valid input returns `200` and `data: null`; subsequent login fails (`401`) with the old password and succeeds (`200`) with the new password.
- Calling `GET /api/auth/me`, `PUT /api/auth/me`, or `PATCH /api/auth/me/password` with missing, malformed, or expired JWT returns `401`.
- Reject an external image URL with `400`.
- Reject an image URL with a mismatched purpose with `400`.
- Reject an image URL pointing to a missing file with `400`.
- Replacing or removing an image deletes the old file after a successful database update, provided no other record references it.
- A failed profile update preserves the current image and its file.

## Database migration

For existing databases created before `phone` and `image` were added to `schema.sql`, apply `backend/db/migrations/005-add-user-phone-and-image.sql` to add the nullable `phone` (`VARCHAR(15)`) and `image` (`VARCHAR(255)`) columns to `users`.
