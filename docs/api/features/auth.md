# Auth – Register, Login and Profile

## Endpoints

| Method | Path | Auth | Purpose |
| ------ | ---- | ---- | ------- |
| POST | `/api/auth/register` | Public | Create an account |
| POST | `/api/auth/login` | Public | Verify credentials and issue a JWT |
| GET | `/api/auth/me` | Required | Get the current user's profile |
| PUT | `/api/auth/me` | Required | Update the current user's full name and phone |
| PATCH | `/api/auth/me/password` | Required | Change the current user's password |

Register and login are implemented in `backend/src/routes/auth.routes.js`. The three `/api/auth/me` endpoints are added by the profile story ("Manage profile settings"). Shared rules (envelope, status codes, naming) are in [conventions.md](../conventions.md). Image upload rules are in [uploads.md](uploads.md).

### Register

Request:

```json
{ "name": "Coffee Owner", "email": "owner@example.com", "password": "password123" }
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

### Get profile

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
    "image": "/uploads/users/3f2c1a9e-8b7d-4c1e-9a52-6d0e4b7f1c20.jpg",
    "created_at": "2026-12-01T03:15:00.000Z"
  }
}
```

`phone` and `image` are `null` when the user has not set them. `image` is a path on the backend server (not under `/api`), see [uploads.md](uploads.md). The response never contains the password or `role`.

### Update profile

`PUT /api/auth/me` → `200`

Request:

```json
{
  "name": "Coffee Owner",
  "phone": "0901234567",
  "image": "/uploads/users/3f2c1a9e-8b7d-4c1e-9a52-6d0e4b7f1c20.jpg"
}
```

Successful response: same shape as Get profile, with the saved values and `message: "Profile updated"`. The FE uses it to refresh the name and initials in the auth state without a reload or a new login.

### Change password

`PATCH /api/auth/me/password` → `200`

Request:

```json
{ "current_password": "password123", "new_password": "newpassword456" }
```

Successful response:

```json
{ "success": true, "message": "Password changed", "data": null }
```

Error example (wrong current password) → `400`

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "current_password", "message": "Current password is incorrect" }]
}
```

## Business rules

1. Register and login are public; all other protected API calls send `Authorization: Bearer <token>`.
2. Email is trimmed and converted to lowercase before it is stored or used to look up an account. Treat email as case-insensitive in FE forms as well.
3. Passwords are hashed by the backend with bcrypt. Never store or log a password, and never expect a password in a response.
4. The first account created receives the `owner` role; subsequent accounts receive `staff`. The FE v1 does not use roles to gate screens or actions.
5. A successful registration returns the new user but no token. The user must login to obtain a token.
6. A successful login returns a JWT and user profile. The token currently expires after one day by default (server configuration may override this); there is no refresh-token endpoint.
7. Use the returned token for authenticated requests. The backend validates it and confirms that the associated user still exists on every protected request.
8. Missing, malformed, invalid, expired, or unrecognized-user tokens produce `401`. The FE should clear the stored token and return the user to `/login` on an authenticated request receiving `401` (per the frontend guide).
9. Do not reveal whether an email exists during login. Unknown email and incorrect password both return `401` with `Invalid email or password`.
10. Registration with an already-used email returns `409` and a field error for `email`.

### Profile

11. `GET /api/auth/me` and `PUT /api/auth/me` act only on the user identified by the token. The user id never comes from the URL or the body.
12. Only `name`, `phone` and `image` can be updated. `email`, `role` and `created_at` in the body are ignored.
13. `PUT` replaces `name` and `phone`: if `phone` is missing, empty or only spaces, it is saved as `null`. `image` is the exception: if it is missing the current photo stays, `null` removes it, and a URL replaces it.
14. `name` is trimmed before it is saved. `phone` is saved without spaces.
15. The schema adds `phone varchar(10) NULL` and `image varchar(255) NULL` to the `users` table (`schema.sql`). `image` must be a URL returned by `POST /api/uploads` with `purpose: "user"` that no other record uses (see [uploads.md](uploads.md)). When the photo is replaced or removed, the old file is deleted after the save succeeds.

### Change password

16. The password changes only when `current_password` matches the stored hash. A wrong `current_password` returns `400` with a field error, **not** `401`, so the FE does not treat it as an expired session and does not log the user out.
17. `new_password` follows the register password rule (8–72 UTF-8 bytes) and must be different from `current_password`.
18. The new password is hashed with bcrypt. The token of the current session stays valid, so the user stays logged in. Old passwords stop working for login right away.
19. The response has `data: null`. Passwords are never logged or returned.

## Validation

| Field | Rule | Error message |
| ----- | ---- | ------------- |
| name (register) | Required string after trimming; maximum 100 characters | `Name is required (max 100 characters)` |
| email (register) | Required; valid email format; maximum 255 characters; trimmed and lowercased | `Email is invalid` |
| password (register) | Required string; 8–72 UTF-8 bytes | `Password must be 8-72 characters` |
| email (login) | Required string; trimmed and lowercased; format is not separately validated by login middleware | `Email is required` |
| password (login) | Required string | `Password is required` |
| name (update profile) | Required string after trimming; maximum 100 characters | `Name is required (max 100 characters)` |
| phone (update profile) | Optional; after removing spaces it must be exactly 10 digits and start with `0` | `Phone must be 10 digits starting with 0` |
| image (update profile) | Optional; `null`, or a URL from `POST /api/uploads` with `purpose: "user"`, file exists, not used by another record | `Invalid image` / `Image is already in use` |
| current_password | Required string | `Current password is required` |
| current_password | Must match the stored password | `Current password is incorrect` |
| new_password | Required string; 8–72 UTF-8 bytes | `Password must be 8-72 characters` |
| new_password | Must be different from `current_password` | `New password must be different from the current password` |

Validation failures return `400`, `message: "Validation failed"`, and `errors[]` with `field` and `message`. A malformed JSON body returns `400` with `message: "Invalid JSON body"`. All validation problems are returned together, not one at a time.

## Edge cases

- Email matching ignores leading/trailing whitespace and letter case.
- Registering an existing email returns `409`, `message: "Email already exists"`, and an email field error.
- Login with an unknown email or wrong password returns the same `401` response.
- Empty or missing request fields return `400`; the form should show field-level errors when supplied.
- Register success does not authenticate the user; send them to the login page.
- Login success should save `data.token` using the frontend guide's `sbo_access_token` key and keep `data.user` in auth state. The user response does not include `role`.
- A token can become invalid or expire; authenticated API `401` requires clearing local auth state and redirecting to login.
- After a page reload, the FE can load the current user from `GET /api/auth/me`. The login `user` object has no `phone`, `image` or `created_at`, so the Profile page and the header avatar read them from `GET /api/auth/me` (the FE calls it right after login).
- `PUT /api/auth/me` with `email` in the body: the field is ignored and the email does not change.
- `PUT /api/auth/me` with `phone: ""` or `phone: null`: phone is cleared and saved as `null`.
- `PUT /api/auth/me` without `image`: the current photo stays. With `image: null`: the photo is removed and the old file is deleted.
- `PUT /api/auth/me` with an external URL, a URL of another folder (e.g. an ingredient image) or a file that does not exist: `400`, `Invalid image`.
- `PUT /api/auth/me` fails validation (e.g. a bad phone) while sending a new `image`: nothing is saved and the old photo stays.
- `PATCH /api/auth/me/password` with a wrong `current_password` returns `400`, so the user stays logged in.
- `PATCH /api/auth/me/password` where `new_password` equals `current_password` returns `400`.
- A missing or invalid token on any `/api/auth/me` endpoint returns `401`.

## Test cases

Register and login:
- Register the first account and confirm `201`, user profile and `role: "owner"`, with no password or token in the response.
- Register a later account and confirm `role: "staff"`.
- Register with missing/blank name, invalid email, too-long name/email, and password below 8 or above 72 bytes; confirm `400` and field errors.
- Register with email casing/whitespace variation and confirm normalized uniqueness; duplicate returns `409`.
- Login with valid credentials and confirm `200`, token and user profile.
- Login with wrong password and unknown email; both return the same `401` message.
- Login with missing email or password; confirm `400` field errors.
- Call a protected endpoint with no token, malformed token, expired token, and a token for a deleted/nonexistent user; confirm `401`.
- Confirm the FE attaches the bearer token, persists and clears auth state as described, and redirects after `401`.

Get and update profile:
- `GET /api/auth/me` returns `id`, `name`, `email`, `phone`, `created_at`, and no password or `role`.
- `PUT /api/auth/me` with a valid name and phone → `200`; a following `GET` returns the new values, also after reload.
- `PUT` with name `"  Anna  "` → saved as `Anna`. Phone `"090 123 4567"` → saved as `0901234567`.
- `PUT` with a blank name, a name over 100 characters, or a phone that is too short, too long, has letters, or does not start with `0` → `400` with the field error.
- `PUT` with no phone, or an empty phone → `200`, `phone: null`.
- `PUT` with `email` or `role` in the body → `200`, those values do not change.
- Upload a photo with `purpose: user`, then `PUT` with its `url` → `200`. `GET /api/auth/me` returns `image`, also after reload, and the header shows the photo.
- `PUT` without `image` → the photo does not change. `PUT` with `image: null` → `image` is `null` and the old file is deleted.
- `PUT` with a new `url` while one exists → the new photo is used and the old file is deleted.
- `PUT` with an external link, a category or ingredient `url`, or a `url` already used by another record → `400` with the `image` error.
- Two users: user A updates the profile and user B's data does not change.
- Missing, malformed or expired token on `GET` and `PUT` → `401`.
- After saving, the name and initials in the header change without login again.

Change password:
- Correct `current_password` and a valid `new_password` → `200`, `data: null`. Login with the new password works; login with the old password returns `401`.
- Wrong `current_password` → `400` with an error on `current_password`. The token still works afterwards.
- `new_password` shorter than 8 or longer than 72 bytes → `400` with the field error.
- `new_password` equal to `current_password` → `400`.
- A missing `current_password` or `new_password` → `400`. Both problems together return both errors.
- The new password is stored as a bcrypt hash and does not appear in the response or the logs.
- Missing, malformed or expired token → `401`.