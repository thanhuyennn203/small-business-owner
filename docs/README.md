# Small Business Owner – Coffee Shop Inventory

A web app that helps a small coffee shop owner track ingredient stock, get restock alerts, and see usage history.

## 1. Problem

**Persona:** the owner of a small coffee shop.

| Pain point | Our solution |
| :---- | :---- |
| Stock is tracked by hand | Inventory list with search, filter, and full CRUD |
| Ingredients often run out | Dashboard alerts for low and out-of-stock items |
| No usage history | Stock IN/OUT log with filters by ingredient, type, and date |

**Main journey:** log in → see the dashboard alerts → record stock IN/OUT → check history → restock.

## 2. Features

- **Auth:** register, login (JWT)
- **Inventory:** ingredient CRUD, search, filter by category/status, soft delete and restore
- **Categories:** CRUD (cannot delete a category that still has ingredients)
- **Stock IN/OUT:** every change is logged in one DB transaction
- **Stock history:** filter by ingredient, type, date range
- **Dashboard:** KPI cards, restock alerts, recent activity, charts

Stock status: `Out of Stock` (quantity ≤ 0) · `Low Stock` (quantity ≤ minimum stock) · `In Stock`.

## 3. Tech stack

| Layer | Technology |
| :---- | :---- |
| Frontend | React, Vite, Ant Design, React Router, Axios, Recharts, dayjs |
| Backend | Node.js, Express, `mysql2` (plain SQL), JWT, bcrypt |
| Database | MySQL (`coffee_shop_inventory`) |
| Tools | Jira, GitHub, Bruno, ESLint, Prettier |

## 4. Repository structure

```
sbo-inventory-app/
├── backend/      # Express API (routes → controllers → services), database/schema.sql, seed.sql
├── frontend/     # React app (feature-based folders)
├── bruno/        # API collection for testing
├── docs/api/     # API conventions and feature business rules
├── CONTRIBUTING.md
└── README.md
```

## 5. Run locally

**Requirements:** Node.js ≥ 20, npm ≥ 10, MySQL 8 running on `localhost:3306`.

### 5.1 Database

```sh
mysql -u root -p < backend/database/schema.sql
mysql -u root -p < backend/database/seed.sql
```

### 5.2 Backend (http://localhost:5000)

```sh
cd backend
npm ci
cp .env.example .env      # then fill in your values
npm run dev
```

`backend/.env`:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=coffee_shop_inventory
JWT_SECRET=change_me
JWT_EXPIRES_IN=1d
CLIENT_ORIGIN=http://localhost:5173
```

### 5.3 Frontend (http://localhost:5173)

```sh
cd frontend
npm ci
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
npm run dev
```

`frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_USE_MOCK=false       # true = use mock data while the backend is not ready
VITE_ENABLE_AUTH=true
```

### 5.4 Useful scripts

| Folder | Command | Purpose |
| :---- | :---- | :---- |
| `frontend` | `npm run dev` | Start dev server |
| `frontend` | `npm run format` / `npm run lint` | Format and lint before commit |
| `frontend` | `npm run build` | Check the production build before a PR |
| `backend` | `npm run dev` | Start API with auto reload |

## 6. API

- Rules and endpoint list: [`docs/api/conventions.md`](docs/api/conventions.md)
- Feature business rules: [`docs/api/features/`](docs/api/features/)
- Try the API: open [`bruno/`](bruno/) in the Bruno VS Code extension.

## 7. Demo script (local)

1. Register and log in.
2. Add categories and ingredients (one with low quantity).
3. Open the dashboard: see the low-stock alert.
4. Record a Stock OUT that drops an item to Low/Out of stock; record a Stock IN to fix it.
5. Open Stock History and filter by ingredient and date.
6. Search and filter the inventory; delete and restore an ingredient.

## 8. Team

| Member | Role | Area |
| :---- | :---- | :---- |
| Nguyễn Thị Thanh Huyền | Leader (PO / Scrum Master), Backend | Planning, review, releases |
| Nguyễn Vũ Nhật Thảo | Backend | See Jira |
| Nguyễn Thị Quỳnh Nga | Backend | See Jira |
| Hứa Thị Ngọc Huyền | Frontend | Dashboard, Categories |
| Phạm Bảo Hân | Frontend | Inventory |
| Nguyễn Ngọc Tường Vân | Frontend | Stock history, Auth UI |
| Văn Thị Hương Duyên | Fullstack | API contract, integration |

Every contribution is traceable through Jira issues (`SBO-<n>`), branches, commits, and PRs.

## 9. Working agreement

Workflow, branch and commit rules, PR review, and Definition of Done are in [`CONTRIBUTING.md`](CONTRIBUTING.md).

## 10. Roadmap

- **Sprint 1 (must have):** auth, inventory CRUD, categories, stock IN/OUT, history, dashboard
- **Sprint 2 (nice to have):** Excel import/export, periodic reports and restock suggestions, Docker
