# Contributing Guide

Project: **Small Business Owner** – inventory management for a small coffee shop. Jira project key: **`SBO`**

> **Golden rule:** always include the Jira issue key (e.g. `SBO-12`) in your branch name, commit messages, and PR title. This is how GitHub and Jira link automatically.

Before you code, read: [`README.md`](README.md) (setup), [`docs/api/conventions.md`](docs/api/conventions.md) (API rules), and `docs/api/features/<feature>.md` (business rules of your feature). Frontend members also read [`docs/frontend/frontend-guide.md`](docs/frontend/frontend-guide.md).

---

## 1. Workflow

1. Pick an issue on Jira and move it to **In Progress**.
2. Update `develop` and create a branch from it.
3. Make small, frequent commits on your branch.
4. Push the branch to GitHub (Jira only sees what is pushed).
5. Open a Pull Request into `develop`.
6. Get at least **1 approval** from a teammate.
7. The approver uses **Squash and merge**. The branch is deleted automatically.
8. Move the Jira issue to **Done** (or let a smart commit / automation do it).

```sh
git checkout develop
git pull origin develop
git checkout -b feature/SBO-12-inventory-list
# work, then commit
git add .
git commit -m "feat(SBO-12): add inventory list API"
git push -u origin feature/SBO-12-inventory-list
```

## 2. Repository structure

```
sbo-inventory-app/
├── backend/      # Node.js + Express + MySQL
├── frontend/     # React + Vite + Ant Design
├── bruno/        # API collection (.bru). Backend creates and updates, frontend pulls and tests
├── docs/
│   ├── api/      # conventions.md + features/<feature>.md
│   └── frontend/ # frontend-guide.md
├── CONTRIBUTING.md
└── README.md
```

Work only in your own area. A change that touches both `frontend/` and `backend/` should be split into two PRs unless the issue says otherwise.

## 3. Branches

| Branch | Purpose | Direct push |
| :---- | :---- | :---- |
| `main` | Stable, demo-ready code | No |
| `develop` | Integration of finished work | No |
| `feature/SBO-<n>-<description>` | New feature or story | Yes |
| `bugfix/SBO-<n>-<description>` | Bug fix | Yes |
| `chore/SBO-<n>-<description>` | Setup, config, docs, tooling | Yes |

Rules:

- One issue = one branch, always created from the latest `develop`.
- Use lowercase and kebab-case for the description (words separated by `-`).
- The issue key must be uppercase and exact (`SBO-12`, not `sbo-12`).
- Never commit directly to `main` or `develop`. Check your branch with `git status` before editing.

Examples:

```
feature/SBO-12-inventory-list
feature/SBO-15-restock-alerts
bugfix/SBO-31-fix-search-empty-keyword
chore/SBO-2-add-contributing
```

Jira's auto-generated names (e.g. `SBO-12-inventory-list`) also link correctly, but please keep the type prefix so branch types are easy to scan.

## 4. Commit messages

Format (Conventional Commits + issue key):

```
<type>(SBO-<n>): <short description>
```

| Type | Use for |
| :---- | :---- |
| `feat` | A new feature |
| `fix` | A bug fix |
| `docs` | Documentation only |
| `refactor` | Code change that does not alter behavior |
| `test` | Adding or updating tests |
| `chore` | Config, dependencies, tooling |

Rules:

- Write in English, imperative mood: `add`, `fix`, `update`, `remove`.
- Lowercase, no trailing period, first line up to ~72 characters.
- One logical change per commit.
- Always use `-m` to avoid opening the editor: `git commit -m "..."`.
- Never commit `.env`, secrets, or `node_modules`.

Examples:

```
feat(SBO-12): add inventory list API
fix(SBO-31): handle empty keyword in search
docs(SBO-2): add contributing guide
chore(SBO-1): add gitignore
test(SBO-9): add unit tests for stock service
```

### Optional: Jira smart commits

Add a command to change status or log time from a commit (works only after the commit is pushed):

```
SBO-12 #in-progress start inventory list API
SBO-12 #done finish inventory list API
SBO-12 #time 2h #comment API done
```

Status names are lowercase and hyphenated, and must match your board. Your git email must match your Jira account email.

## 5. Pull requests

- **Title:** `[SBO-12] Add inventory list API`
- **Base branch:** `develop` (only the leader opens `develop` → `main`).
- Fill in the PR template: description, how to test, screenshots for UI changes.
- Keep PRs small and focused on one issue. Use **Draft** for unfinished work.
- Assign a reviewer in the **Reviewers** field and notify them in the team chat. Frontend PRs should have a frontend teammate as reviewer (see the [frontend guide](docs/frontend/frontend-guide.md) §7).
- Review the diff yourself before requesting review.

### Before opening a PR

- [ ] Pulled the latest `develop` and resolved conflicts (`git pull --ff-only origin develop`)
- [ ] `npm run format`, `npm run lint`, and `npm run build` (frontend) pass
- [ ] Backend starts without errors and the endpoint works in Bruno (update the `.bru` file)
- [ ] No `console.log`, unused imports, or console warnings left
- [ ] Screenshot attached for UI changes

### Merge conditions

- [ ] At least 1 approval from someone other than the author
- [ ] All review conversations are resolved
- [ ] No merge conflicts with `develop`
- [ ] Runs locally without errors
- [ ] Meets the Acceptance Criteria on Jira

### Who merges

- The **approver** clicks **Squash and merge**. The author does not approve or merge their own PR.
- Aim to review and merge within **1 working day**.

### Reviewing

- Review within 24 working hours.
- Be specific and polite. Mark comments as *required* or *suggestion*.
- Choose **Approve**, **Request changes**, or **Comment**.
- Authors fix feedback and click **Resolve conversation**.

## 6. Releases (leader only)

- At the end of each Sprint (after Sprint Review) or before a demo, open a PR from `develop` into `main`.
- Run the main flows locally, then merge using **Create a merge commit** (keeps `develop` and `main` histories aligned).

## 7. Jira status

| Event | Status |
| :---- | :---- |
| Start working | To Do → In Progress |
| PR opened | In Progress → In Review |
| PR merged | In Review → Done |

Move cards manually, or use smart commits above, unless Jira Automation is configured.

## 8. Code conventions

### General

- Names for variables, functions, files, and commits are in English.
- Variables and functions: `camelCase`. React components: `PascalCase` (`InventoryList.jsx`). Constants: `UPPER_SNAKE_CASE`. Database tables and columns: `snake_case`.
- Format with Prettier and lint with ESLint before committing.
- Keep configuration in `.env` and commit a `.env.example`.
- No hardcoded URLs, colors, or status strings. Use env variables and constants.

### Backend (`backend/`)

- Flow: `routes` → `controllers` → `services`. SQL and business logic only in `services`.
- Plain SQL with `mysql2`, always parameterized. No ORM.
- Throw `AppError` for expected errors; the error middleware formats the response.
- Follow the response format and status codes in [`docs/api/conventions.md`](docs/api/conventions.md).
- Schema changes go in `database/schema.sql`, sample data in `database/seed.sql`, in the same PR as the code.

### Frontend (`frontend/`)

Full rules: [`docs/frontend/frontend-guide.md`](docs/frontend/frontend-guide.md) §7. Key points:

- Feature-based folders: `src/features/<feature>/{pages,components,hooks}`. Each dev owns their feature folder.
- UI components never call `axios` directly. Use `src/services/*` and hooks.
- Colors come from `src/theme/antdTheme.js` or `src/styles/variables.css`. Use Ant Design components first.
- Every screen that loads data handles 4 states: loading, empty, error, success.
- Prefer components under ~200 lines.
- Handlers: `handle<Action>` inside components, `on<Action>` for props.

## 9. API conventions and business rules

- Shared API rules live in `docs/api/conventions.md`; feature business rules live in `docs/api/features/<feature>.md`.
- Read both before starting a feature.
- The developer assigned to a feature writes its business rules before coding.
- To create or change a rule, open a PR into `develop`; never edit it only in chat or Jira.
- If code changes a rule, update the doc and tests in the same PR.
- The leader approves changes to conventions and business rules, and settles disagreements.
- Docs-only changes use a `chore/SBO-<n>-<description>` branch and a `docs(SBO-<n>): ...` commit.
- Notify the team after merging a change that affects other features.

## 10. Definition of Done

- [ ] Acceptance Criteria on Jira are met
- [ ] Works locally with no console errors
- [ ] PR reviewed, approved, and merged into `develop`
- [ ] README or docs updated if setup or behavior changed
- [ ] Jira issue moved to **Done**