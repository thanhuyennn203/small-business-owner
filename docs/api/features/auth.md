# Auth – Register and Login

## Endpoints

| Method | Path | Auth | Purpose |
| ------ | ---- | ---- | ------- |
| POST | `/api/auth/register` | Public | Create an account |
| POST | `/api/auth/login` | Public | Verify credentials and issue a JWT |

These are the auth endpoints currently implemented in `backend/src/routes/auth.routes.js`. The shared conventions also mention `GET /api/auth/me`, but that endpoint is not currently implemented; do not make the FE depend on it until it is added.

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

## Business rules

1. Register and login are public; all other protected API calls send `Authorization: Bearer <token>`.
2. Email is trimmed and converted to lowercase before it is stored or used to look up an account. Treat email as case-insensitive in FE forms as well.
3. Passwords are hashed by the backend. Never store or log a password, and never expect a password in a response.
4. The first account created receives the `owner` role; subsequent accounts receive `staff`. The FE v1 does not use roles to gate screens or actions.
5. A successful registration returns the new user but no token. The user must login to obtain a token.
6. A successful login returns a JWT and user profile. The token currently expires after one day by default (server configuration may override this); there is no refresh-token endpoint.
7. Use the returned token for authenticated requests. The backend validates it and confirms that the associated user still exists on every protected request.
8. Missing, malformed, invalid, expired, or unrecognized-user tokens produce `401`. The FE should clear the stored token and return the user to `/login` on an authenticated request receiving `401` (per the frontend guide).
9. Do not reveal whether an email exists during login. Unknown email and incorrect password both return `401` with `Invalid email or password`.
10. Registration with an already-used email returns `409` and a field error for `email`.

## Validation

| Field | Rule | Error message |
| ----- | ---- | ------------- |
| name (register) | Required string after trimming; maximum 100 characters | `Name is required (max 100 characters)` |
| email (register) | Required; valid email format; maximum 255 characters; trimmed and lowercased | `Email is invalid` |
| password (register) | Required string; 8–72 UTF-8 bytes | `Password must be 8-72 characters` |
| email (login) | Required string; trimmed and lowercased; format is not separately validated by login middleware | `Email is required` |
| password (login) | Required string | `Password is required` |

Validation failures return `400`, `message: "Validation failed"`, and `errors[]` with `field` and `message`. A malformed JSON body returns `400` with `message: "Invalid JSON body"`.

## Edge cases

- Email matching ignores leading/trailing whitespace and letter case.
- Registering an existing email returns `409`, `message: "Email already exists"`, and an email field error.
- Login with an unknown email or wrong password returns the same `401` response.
- Empty or missing request fields return `400`; the form should show field-level errors when supplied.
- Register success does not authenticate the user; send them to the login page.
- Login success should save `data.token` using the frontend guide's `sbo_access_token` key and keep `data.user` in auth state. The user response does not include `role`.
- A token can become invalid or expire; authenticated API `401` requires clearing local auth state and redirecting to login.
- `GET /api/auth/me` is listed in shared conventions but is not present in the current router. A page reload therefore cannot retrieve the current profile from that endpoint yet; use the locally retained user only if the app's auth persistence design permits it.

## Test cases

- Register the first account and confirm `201`, user profile and `role: "owner"`, with no password or token in the response.
- Register a later account and confirm `role: "staff"`.
- Register with missing/blank name, invalid email, too-long name/email, and password below 8 or above 72 bytes; confirm `400` and field errors.
- Register with email casing/whitespace variation and confirm normalized uniqueness; duplicate returns `409`.
- Login with valid credentials and confirm `200`, token and user profile.
- Login with wrong password and unknown email; both return the same `401` message.
- Login with missing email or password; confirm `400` field errors.
- Call a protected endpoint with no token, malformed token, expired token, and a token for a deleted/nonexistent user; confirm `401`.
- Confirm the FE attaches the bearer token, persists and clears auth state as described, and redirects after `401`.
