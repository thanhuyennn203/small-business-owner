# Frontend Guide

Architecture, structure, and rules for the **frontend** of Small Business Owner (BOBA Team).

> **Status:** Locked (v2.1, 17/12/2026). Replaces `FRONTEND_STRUCTURE.md` v2.0.

**Related docs**

| Topic | Where |
| :---- | :---- |
| Run the project, env variables, ports | [README](../../README.md) §5 |
| Git, branches, commits, PR, review | [CONTRIBUTING](../../CONTRIBUTING.md) |
| API format, status codes, endpoints | [API conventions](../api/conventions.md) |
| Business rules per feature | [`docs/api/features/`](../api/features/) |

**Source of truth for data:** MySQL schema `coffee_shop_inventory` (`users`, `categories`, `ingredients`, `stock_transactions`).

---

## 1. Tech stack

| Item | Choice | Why |
| :---- | :---- | :---- |
| Framework | React + Vite (JavaScript, `.jsx`) | Fast hot reload, matches bootcamp knowledge |
| UI library | Ant Design v5 + `@ant-design/icons` | Ready-made `Table`, `Form`, `Modal`, `Layout`, `message`, `notification` |
| Routing | `react-router-dom` | SPA pages + `ProtectedRoute` |
| HTTP | `axios` | One client with interceptors for JWT and errors |
| Dates | `dayjs` | Works with AntD `DatePicker` |
| Charts | `recharts` | Dashboard charts |
| Font | `@fontsource/roboto` | Bundled locally, works offline in demo |
| Excel (Sprint 2) | `xlsx` | Import/export, added in a separate PR |
| Quality | `eslint`, `prettier`, `eslint-config-prettier` | Same code style for everyone |

Do **not** add Tailwind (conflicts with AntD) or a separate toast library. Use AntD `message` / `notification`. For custom styles use CSS Modules (`*.module.css`).

## 2. Design system

Palette "Boba Tea&Coffee": https://coolors.co/palette/8c1c13-bf4342-e7d7c1-a78a7f-735751

| Hex | Name | Use |
| :---: | :---- | :---- |
| `#8C1C13` | Deep Espresso Red | `colorPrimary`: main buttons, selected menu item, links |
| `#BF4342` | Warm Brick Red | Hover, `colorError`, `Out of Stock` and `Stock OUT` tags, danger buttons |
| `#E7D7C1` | Cream Latte | Active menu background, highlight surfaces |
| `#A78A7F` | Mocha Taupe | Borders, secondary text |
| `#735751` | Roasted Coffee Brown | Headings and main text |
| `#FAF6F0` / `#FFFFFF` | Milk Foam / White | Page background / cards, modals, tables |
| `#2E7D32` / `#D97706` | Status colors | `In Stock` and `Stock IN` (green), `Low Stock` (amber) |

Font: **Roboto** (400, 500, 700).

**Rule:** define colors once in `src/theme/antdTheme.js` and `src/styles/variables.css`. Never hardcode hex values in components.

```js
// src/theme/antdTheme.js
export const antdTheme = {
  token: {
    colorPrimary: '#8C1C13',
    colorPrimaryHover: '#BF4342',
    colorError: '#BF4342',
    colorSuccess: '#2E7D32',
    colorWarning: '#D97706',
    colorTextBase: '#3A2A27',
    colorTextHeading: '#735751',
    colorTextSecondary: '#735751',
    colorBorder: '#D8C7BA',
    colorBgLayout: '#FAF6F0',
    colorBgContainer: '#FFFFFF',
    borderRadius: 8,
    fontFamily: "'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  components: {
    Layout: { siderBg: '#FFFFFF', headerBg: '#FFFFFF', bodyBg: '#FAF6F0' },
    Menu: { itemSelectedBg: '#E7D7C1', itemSelectedColor: '#8C1C13', itemHoverBg: '#F5EDE2' },
    Table: { headerBg: '#F5EDE2', headerColor: '#735751', rowHoverBg: '#FAF6F0' },
    Button: { fontWeight: 500 },
  },
};
```

## 3. Data to screens

```mermaid
flowchart LR
    User["Owner (Browser)"] --> FE["React + Vite + Ant Design :5173"]
    FE -->|"Axios + JWT (Vite proxy /api)"| BE["Express API :5000"]
    BE -->|"SQL / transaction"| DB["MySQL"]
```

| DB table | FE screens and components |
| :---- | :---- |
| `users` | **Login** and **Register** pages (`Form`, `Input`, `Card`); `AuthContext` keeps token and user; `ProtectedRoute`; user name and **Logout** in the sidebar. No roles in v1 (ignore any `role` field) |
| `categories` | **Categories** page: `Table`, `Modal` add/edit, `Popconfirm` delete (show a friendly message on `409`). Category `Select` in the ingredient form and filter in Inventory |
| `ingredients` | **Inventory** page: `Table` with debounced search, filters (category, status), "Show Deleted" switch, pagination. Add/Edit `Modal` (**`quantity` is locked when editing**; change it only via Stock IN/OUT). Soft delete and **Restore**. Restock alert for low/out items |
| `stock_transactions` | Shared **Record Stock IN/OUT** `Modal` (opened from Inventory or History; block `OUT` above current stock). **Stock History** page with filters (ingredient, type, date range). **Recent Activities** and IN/OUT chart on Dashboard |

### Routes

| Route | Page | Content | Priority |
| :---- | :---- | :---- | :---- |
| `/login` | Login | Email, password; redirect to `/dashboard` | Sprint 1 (flag `VITE_ENABLE_AUTH`) |
| `/register` | Register | Name, email, password, confirm; handle `409` | Sprint 1 |
| `/dashboard` | Dashboard | Alert banner, 4 KPI cards (Total Active Items, Low Stock, Out of Stock, Transactions Last 7 Days), charts, low-stock table, recent activities | Sprint 1 |
| `/inventory` | Inventory | Toolbar, table, row actions (Stock IN/OUT, Edit, Delete/Restore); Excel in Sprint 2 | Sprint 1 |
| `/categories` | Categories | Table with ingredient count, add/edit/delete | Sprint 1 |
| `/history` | Stock History | Filters, `+ Record Stock IN/OUT`, audit table; export in Sprint 2 | Sprint 1 |
| `*` | Not Found | AntD `Result status="404"` with a back button | Sprint 1 |

### Stock status

Same rule as the backend: see [API conventions §5](../api/conventions.md). Put it in `src/utils/stockHelpers.js` as `getStockStatus(quantity, minimumStock)` and use `Number(...)` on both values. Tag colors: Out of Stock `#BF4342`, Low Stock `#D97706`, In Stock `#2E7D32`.

## 4. Folder structure

```
frontend/
├── public/favicon.ico
├── src/
│   ├── app/                  # App.jsx (ConfigProvider + AntdApp + AuthProvider), routes.jsx
│   ├── assets/               # logo.svg
│   ├── components/
│   │   ├── common/           # StatusBadge, PageLoader, EmptyState, ErrorState
│   │   └── layout/           # MainLayout, Sidebar, PageHeader
│   ├── constants/            # routes, apiEndpoints, stockStatus, units, pagination
│   ├── contexts/             # AuthContext.jsx
│   ├── features/             # one folder per feature, each with its owner
│   │   ├── auth/             # pages/, components/ProtectedRoute.jsx
│   │   ├── dashboard/        # pages/, components/, hooks/useDashboardData.js
│   │   ├── inventory/        # pages/, components/, hooks/useIngredients.js
│   │   ├── categories/       # pages/, components/, hooks/useCategories.js
│   │   └── stock-history/    # pages/, components/ (incl. StockTransactionModal), hooks/
│   ├── hooks/                # useDebounce.js (300ms)
│   ├── services/             # apiClient.js, authService, categoryService, ingredientService,
│   │                         # stockTransactionService, dashboardService, mock/mockData.js
│   ├── styles/               # variables.css, global.css
│   ├── theme/                # antdTheme.js
│   ├── utils/                # formatDate, formatNumber, stockHelpers, validators, excelHelpers (Sprint 2)
│   └── main.jsx              # imports Roboto, antd reset, styles; renders <App />
├── .env.example              # committed
├── .env                      # personal, not committed
├── .nvmrc                    # 20
├── .prettierrc
├── eslint.config.js
├── index.html                # title: "Boba Tea&Coffee — Inventory Management"
├── package.json
├── package-lock.json         # must be committed
└── vite.config.js
```

## 5. Environment

### Rules

- Node.js **20 LTS** (`.nvmrc`), npm ≥ 10. Use **npm only** (no `yarn`, no `pnpm`).
- After pulling, if `package-lock.json` changed, run `npm ci`.
- Need a new library? Tell the team chat first. One person installs it and commits **both** `package.json` and `package-lock.json` in the PR.
- Never commit `node_modules/` or `.env`.

Daily commands, ports, and env variables are in the [README](../../README.md) §5.

### First-time setup (one person, Phase 0)

On a branch `chore/SBO-<n>-setup-frontend-base` from `develop`:

```powershell
npm create vite@latest frontend -- --template react
cd frontend
npm install antd @ant-design/icons react-router-dom axios dayjs recharts @fontsource/roboto
npm install -D prettier eslint-config-prettier
```

Add these files:

`.nvmrc`

```text
20
```

`.prettierrc`

```json
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5",
  "printWidth": 100,
  "endOfLine": "lf"
}
```

`.env.example`

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_USE_MOCK=false
VITE_ENABLE_AUTH=true
```

`package.json` scripts

```json
"scripts": {
  "dev": "vite",
  "build": "vite build",
  "preview": "vite preview",
  "lint": "eslint .",
  "format": "prettier --write \"src/**/*.{js,jsx,css,json}\""
}
```

`vite.config.js`

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: { '/api': { target: 'http://localhost:5000', changeOrigin: true } },
  },
});
```

`.gitignore` must include `node_modules`, `dist`, `.env`, `.env.local`, `.env.*.local`.

`src/main.jsx` imports:

```jsx
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import 'antd/dist/reset.css';
import './styles/variables.css';
import './styles/global.css';
```

The setup PR must include: `antdTheme.js`, `MainLayout`, `apiClient.js`, `AuthContext`, `routes.jsx` with placeholder pages. Run `npm run format`, `npm run lint`, `npm run build`, `npm run dev` before opening the PR. After it is merged, the other FE members pull `develop` and work in their own feature folders.

## 6. Working with the backend

- **Ports:** frontend `5173` (`strictPort`), backend `5000`, MySQL `3306`. If the backend port changes, update `vite.config.js` and `.env.example`.
- **CORS:** the backend must allow origin `http://localhost:5173`, methods `GET, POST, PUT, PATCH, DELETE, OPTIONS`, headers `Content-Type, Authorization`.
- **API format and endpoints:** see [API conventions](../api/conventions.md). Do not copy them into the frontend docs.
- **`src/services/apiClient.js`:**
  - `baseURL` from `import.meta.env.VITE_API_BASE_URL`.
  - Request interceptor: read the token from `localStorage` key `sbo_access_token` and send `Authorization: Bearer <token>`.
  - Response interceptor: on `401`, remove the token, show a session-expired message, go to `/login`. Return `error.response?.data?.message` so the UI can show it with `message.error(...)`.
- **Testing before the UI is ready:** the backend updates `.bru` files in [`bruno/`](../../bruno/); pull and run them in the Bruno VS Code extension. While an endpoint is missing, set `VITE_USE_MOCK=true` in your own `.env` to use `src/services/mock/mockData.js` (same JSON shape as the real API). Switch to `false` when the backend is ready.

## 7. Frontend code rules

General naming and Git rules are in [CONTRIBUTING](../../CONTRIBUTING.md) §3–§8. Extra rules for the frontend:

### Naming

- Components and their files: `PascalCase` (`InventoryTable.jsx`).
- Hooks: `use` + `camelCase` (`useIngredients.js`).
- Variables, functions, services, utils: `camelCase`.
- Booleans start with a question word: `isLoading`, `hasError`, `isModalOpen`.
- Handlers: `handle<Action>` inside a component, `on<Action>` for props.
- Constants: `UPPER_SNAKE_CASE`. Feature folders, CSS modules, and URLs: `kebab-case`.

### No hardcode

- No backend URLs in code. Use `VITE_API_BASE_URL` and `src/constants/apiEndpoints.js`.
- No hex colors in components. Use theme tokens or CSS variables (`var(--color-primary)`).
- No magic strings for `'IN'`, `'OUT'`, status values, routes, or page size. Import from `src/constants/`.
- No fixed category list. Always load from `GET /api/categories`.

### Clean code

- UI never calls `axios` or `fetch` directly. Use `src/services/*` and hooks in `features/<name>/hooks/`.
- Do not override AntD internal classes globally. Use `antdTheme.js` or a local `*.module.css`.
- Keep components small (under ~200 lines): split into `Toolbar`, `Table`, `FormModal`.
- Every screen that loads data handles 4 states: **Loading** (`Spin` or table `loading`), **Empty** (`EmptyState`), **Error** (`ErrorState` with Retry), **Success**.
- Validate forms with AntD `rules`: required fields, quantity `> 0`, no `OUT` above current stock.
- No `console.log`, unused imports, or React warnings.

### Team conventions (frontend only)

- A frontend PR should have a **frontend teammate** as reviewer. Backend or fullstack members can also review.
- Attach a **screenshot** to every UI PR.
- Run `npm run format`, `npm run lint`, and `npm run build` before opening a PR.

## 8. Ownership

Phase 0 is the setup PR above. Then each person works in their own feature folders to avoid merge conflicts.

| Member | Role | Features | Folders | Reviewer |
| :---- | :---- | :---- | :---- | :---- |
| Hứa Thị Ngọc Huyền | FE | Dashboard, restock alerts, Categories | `features/dashboard/`, `features/categories/` | Bảo Hân or Tường Vân |
| Phạm Bảo Hân | FE | Inventory (table, search, filters, add/edit, soft delete/restore, pagination) | `features/inventory/` | Ngọc Huyền or Tường Vân |
| Nguyễn Ngọc Tường Vân | FE | Stock IN/OUT modal, Stock History, Login and Register | `features/stock-history/`, `features/auth/` | Ngọc Huyền or Bảo Hân |
| Văn Thị Hương Duyên | Fullstack | FE ↔ BE integration, unblock the team, Excel import/export (Sprint 2) | Whole system | Cross review |
