# Small Business Owner – Coffee Shop Inventory

A web app that helps a small coffee shop owner track ingredient stock, get restock alerts, and see usage history.

## 1. Problem

**Persona:** the owner of a small coffee shop.

| Pain point | Our solution |
| :---- | :---- |
| Stock is tracked by hand | Inventory list with search, filter, and full CRUD |
| Ingredients often run out | Dashboard alerts for low and out-of-stock items |
| No usage history | Stock IN/OUT/COUNT log with filters by ingredient, type, reason, and date |

**Main journey:** log in → see the dashboard alerts → record stock IN/OUT and the daily COUNT → check history → restock.

## 2. Features

- **Auth:** register, login (JWT)
- **Inventory:** ingredient CRUD, search, filter by category/status, soft delete and restore
- **Categories:** CRUD (cannot delete a category that still has ingredients)
- **Stock IN/OUT/COUNT:** every change is logged in one DB transaction with its reason and the quantity before and after; COUNT records the real stock counted at closing time
- **Stock history:** filter by ingredient, type, reason, date range
- **Dashboard:** KPI cards, restock alerts, recent activity, charts

Stock status: `Out of Stock` (quantity ≤ 0) · `Low Stock` (quantity ≤ minimum stock) · `In Stock`.

## 3. Tech stack

| Layer | Technology |
| :---- | :---- |
| Frontend | React, Vite, Ant Design, React Router, Axios, Recharts, dayjs |
| Backend | Node.js, Express, `mysql2` (plain SQL), JWT, bcrypt |
| Database | MySQL (`small_business_owner`) |
| Tools | Jira, GitHub, Bruno, ESLint, Prettier |

## 4. Repository structure

```
small-business-owner/
├── backend/          # Express API (routes → controllers → services)
│   └── database/     # schema.sql, seed.sql
├── frontend/         # React app (feature-based folders)
├── bruno/            # API collection for testing
├── docs/
│   ├── api/          # API conventions and feature business rules
│   └── frontend/     # Frontend guide (stack, design system, structure, rules)
├── package.json      # Scripts to run backend and frontend together
├── CONTRIBUTING.md
└── README.md
```

## 5. First-time setup

**Requirements:** Git, Node.js 22.13+ (or 20.19+ on the 20.x line), npm 10+, MySQL 8.0.13+ running on `localhost:3306`.

Run all commands from the repository root unless stated otherwise.

### 5.1 Clone and install

```sh
git clone <repository-url>
cd small-business-owner
npm ci
npm ci --prefix backend
npm ci --prefix frontend
```

### 5.2 Create the database

These commands work in PowerShell, macOS and Linux. Each one asks for your MySQL password.

```sh
mysql -u root -p --default-character-set=utf8mb4 -e "source backend/database/schema.sql"
mysql -u root -p --default-character-set=utf8mb4 -e "source backend/database/seed.sql"
```

- `schema.sql` creates the `small_business_owner` database and its tables. `seed.sql` adds sample data.
- Run `schema.sql` first. Both files are meant for an empty database.
- No `mysql` command? In MySQL Workbench, open and run `schema.sql`, then `seed.sql`.

### 5.3 Environment files

Create the two `.env` files from the examples. Never commit them.

```sh
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

`backend/.env`:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=small_business_owner
JWT_SECRET=change_me
JWT_EXPIRES_IN=1d
CLIENT_ORIGIN=http://localhost:5173
```

`frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_USE_MOCK=false       # true = use mock data while the backend is not ready
VITE_ENABLE_AUTH=true
```

### 5.4 Start the app

```sh
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000

To run one side only, use `npm run dev:be` or `npm run dev:fe`.

## 6. After pulling new code

```sh
git pull
npm ci
npm ci --prefix backend
npm ci --prefix frontend
npm run dev
```

- Check both `.env.example` files and add any new variables to your `.env`.
- If `schema.sql` or `seed.sql` changed, reset the database (below).

### Reset the database

**Warning:** this deletes all data in your local database.

```sh
mysql -u root -p -e "DROP DATABASE IF EXISTS small_business_owner"
```

Then run the two commands in [5.2](#52-create-the-database) again.

## 7. Scripts

| Folder | Command | Purpose |
| :---- | :---- | :---- |
| root | `npm run dev` | Start backend and frontend together |
| root | `npm run dev:be` / `npm run dev:fe` | Start one side only |
| root | `npm run install:all` | Install all dependencies with `npm install` |
| root | `npm start` | Start API without auto reload |
| root | `npm run build` / `lint` / `format` | Run the frontend script of the same name |
| `frontend` | `npm run format` / `npm run lint` | Format and lint before commit |
| `frontend` | `npm run build` | Check the production build before a PR |
| `backend` | `npm run dev` | Start API with auto reload |

## 8. Troubleshooting

| Problem | Fix |
| :---- | :---- |
| `caching_sha2_password ... RSA public key` | Local development only: add `allowPublicKeyRetrieval: true` to the `mysql2` pool config |
| `Access denied for user` | Check `DB_USER` and `DB_PASSWORD` in `backend/.env` |
| `Unknown database` | Run step 5.2 and check `DB_NAME` |
| `Table already exists` | The database is not empty. Reset it |
| `mysql` is not recognized | Add MySQL's `bin` folder to PATH, or use Workbench |
| `npm ci` fails on a lock file | Make sure `package-lock.json` is committed and matches `package.json` |

## 9. Documentation

| Topic | File |
| :---- | :---- |
| Git workflow, branches, commits, PR, code conventions | [`CONTRIBUTING.md`](CONTRIBUTING.md) |
| API rules and endpoint list | [`docs/api/conventions.md`](docs/api/conventions.md) |
| Business rules per feature | [`docs/api/features/`](docs/api/features/) |
| Frontend stack, design system, folders, rules | [`docs/frontend/frontend-guide.md`](docs/frontend/frontend-guide.md) |
| Try the API | Open [`bruno/`](bruno/) in the Bruno VS Code extension |

## 10. Working agreement

Workflow, branch and commit rules, PR review, and Definition of Done are in [`CONTRIBUTING.md`](CONTRIBUTING.md). Frontend members also read the [frontend guide](docs/frontend/frontend-guide.md).