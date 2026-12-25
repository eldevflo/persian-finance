# Persian Personal Finance App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a publishable Persian (RTL, Jalali-calendar) personal finance web app for fast income/expense logging, a summary dashboard, and spending insight, with a warm Apple-like look in light and dark mode.

**Architecture:** Monorepo. `backend/` is a FastAPI + SQLAlchemy service exposing a JSON API for auth, categories, transactions, and summaries, backed by Postgres (SQLite in dev). `frontend/` is a React + Vite + TypeScript SPA that consumes that API, with Tailwind for theming/RTL, Framer Motion for motion, Recharts for charts, react-i18next for Persian, and a Jalali date layer. Amounts are stored and transported as integers in the currency's minor unit; currency is a display-only per-user setting.

**Tech Stack:** FastAPI, SQLAlchemy, Pydantic v2, Alembic, passlib[bcrypt], python-jose (JWT), pytest, httpx; React, Vite, TypeScript, Tailwind CSS, Framer Motion, Recharts, react-i18next, Howler.js, dayjs + jalali plugin, Vitest + React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-25-persian-finance-app-design.md`

## Global Constraints

- Currency codes: `IRR` (Rial, default), `TOMAN`, `CAD`, `USD`. Display-only — no conversion between currencies.
- Minor units per currency: `IRR` 0 decimals, `TOMAN` 0 decimals, `CAD` 2 decimals, `USD` 2 decimals. Amounts stored/transported as integers in minor units.
- Transaction `type` is one of `income` | `expense`. Category `kind` is one of `income` | `expense`.
- Amounts must be positive integers (> 0).
- All user-facing copy is Persian; UI is RTL; all dates shown as Jalali (Shamsi) with Persian digits (۱۲۳).
- `occurred_on` is stored as a Gregorian date (ISO `YYYY-MM-DD`); Jalali conversion happens only in the frontend display layer.
- At least one of email / phone is required per user and is unique.
- Default user currency is `IRR`; default theme preference is `system`.
- Honor `prefers-reduced-motion`; UI sounds default to muted.

## Review Focus

- **Non-positive / non-integer amount** (0, negative, float): the API must reject with 422; the add-transaction form must block it. → Task 8, Task 16.
- **Duplicate email/phone at register:** must return 409, not a 500. → Task 4.
- **Wrong or expired OTP code:** must return 401/400 and never issue tokens. → Task 5.
- **Deleting a category that has transactions:** transactions must survive (reassigned to an "uncategorized" fallback), not cascade-delete silently. → Task 7, Task 8.
- **Currency formatting edge cases** (zero, large numbers; 0-decimal IRR/TOMAN vs 2-decimal CAD/USD; Persian digits): formatter must be correct for every currency. → Task 12.

---

### Task 1: Backend scaffold, config, DB session, health endpoint

**Files:**
- Create: `backend/pyproject.toml`, `backend/app/__init__.py`, `backend/app/config.py`, `backend/app/db.py`, `backend/app/main.py`
- Test: `backend/tests/test_health.py`, `backend/tests/conftest.py`

**Interfaces:**
- Produces: `app.config.Settings` (pydantic-settings) with `database_url`, `jwt_secret`, `jwt_access_ttl_min`, `jwt_refresh_ttl_days`, `otp_ttl_min`; `app.db.Base`, `app.db.engine`, `app.db.SessionLocal`, `app.db.get_db()` dependency; `app.main.app` (FastAPI instance). `conftest.py` provides a `client` fixture (httpx/TestClient against an in-memory SQLite DB with tables created).

- [ ] **Step 1: Write the failing test** — `test_health.py::test_health_ok`: `GET /health` returns 200 and JSON `{"status": "ok"}`.
- [ ] **Step 2: Run test, verify it fails** — Run: `cd backend && pytest tests/test_health.py -v`. Expected: FAIL (app/import error).
- [ ] **Step 3: Implement** scaffold: `Settings` loading from env with the defaults above, `Base`/`engine`/`SessionLocal`/`get_db`, and `app` with a `GET /health` route returning `{"status": "ok"}`. Wire `conftest.py` to override `get_db` with a SQLite session and create all tables.
- [ ] **Step 4: Run test, verify it passes** — Run: `cd backend && pytest tests/test_health.py -v`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add backend && git commit -m "feat(backend): scaffold app, config, db session, health endpoint"`

---

### Task 2: Data models and migrations

**Files:**
- Create: `backend/app/models.py`, `backend/alembic.ini`, `backend/alembic/env.py`, `backend/alembic/versions/0001_initial.py`
- Test: `backend/tests/test_models.py`

**Interfaces:**
- Produces: SQLAlchemy models on `app.db.Base`:
  - `User(id: int, email: str|None, phone: str|None, password_hash: str|None, display_name: str|None, currency: str = "IRR", theme: str = "system", created_at: datetime)` with a table-level check that `email` or `phone` is non-null and unique indexes on each.
  - `Category(id: int, user_id: int|None, name: str, image_key: str, color_key: str, kind: str)` — `user_id` null means a system default.
  - `Transaction(id: int, user_id: int, type: str, amount: int, category_id: int|None, occurred_on: date, note: str|None, created_at: datetime)`.

- [ ] **Step 1: Write the failing test** — `test_models.py::test_create_user_category_transaction`: create a user, a category, and a transaction via a session; assert they persist with expected defaults (`currency == "IRR"`, `theme == "system"`), and that `amount` round-trips as an int.
- [ ] **Step 2: Run test, verify it fails** — Run: `cd backend && pytest tests/test_models.py -v`. Expected: FAIL (models undefined).
- [ ] **Step 3: Implement** the three models as specified. Configure Alembic (`env.py` targets `Base.metadata`) and write `0001_initial` creating all three tables with the constraints/indexes.
- [ ] **Step 4: Run test, verify it passes** — Run: `cd backend && pytest tests/test_models.py -v`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add backend && git commit -m "feat(backend): add User/Category/Transaction models and initial migration"`

---

### Task 3: Security utilities (password hashing + JWT)

**Files:**
- Create: `backend/app/security.py`
- Test: `backend/tests/test_security.py`

**Interfaces:**
- Produces: `hash_password(raw: str) -> str`; `verify_password(raw: str, hashed: str) -> bool`; `create_access_token(sub: str) -> str`; `create_refresh_token(sub: str) -> str`; `decode_token(token: str) -> dict` (raises on invalid/expired).

- [ ] **Step 1: Write the failing test** — `test_security.py`: `test_hash_roundtrip` (verify true for correct, false for wrong); `test_token_roundtrip` (decoded `sub` matches input, token type claim distinguishes access vs refresh); `test_expired_token_rejected` (a token created with negative ttl raises on decode).
- [ ] **Step 2: Run test, verify it fails** — Run: `cd backend && pytest tests/test_security.py -v`. Expected: FAIL.
- [ ] **Step 3: Implement** using passlib bcrypt for hashing and python-jose for JWT, reading secret/ttls from `Settings`. Include a `type` claim (`access`/`refresh`).
- [ ] **Step 4: Run test, verify it passes** — Run: `cd backend && pytest tests/test_security.py -v`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add backend && git commit -m "feat(backend): password hashing and JWT utilities"`

---

### Task 4: Auth — register and login (email-or-phone + password)

**Files:**
- Create: `backend/app/schemas.py`, `backend/app/auth.py`
- Modify: `backend/app/main.py` (include auth router)
- Test: `backend/tests/test_auth.py`

**Interfaces:**
- Consumes: Task 2 models, Task 3 security.
- Produces: Pydantic schemas `RegisterIn(email: str|None, phone: str|None, password: str, display_name: str|None)`, `LoginIn(identifier: str, password: str)`, `TokenPair(access_token: str, refresh_token: str, token_type: "bearer")`, `UserOut(id, email, phone, display_name, currency, theme)`. Router mounted at `/auth`: `POST /auth/register -> TokenPair` (201), `POST /auth/login -> TokenPair`, `POST /auth/refresh -> TokenPair`.

- [ ] **Step 1: Write the failing test** — `test_auth.py`: `test_register_with_email_returns_tokens`; `test_register_with_phone_returns_tokens`; `test_register_requires_email_or_phone` (neither → 422); `test_register_duplicate_returns_409`; `test_login_with_email_and_phone_identifier_succeeds`; `test_login_wrong_password_401`; `test_refresh_issues_new_access`.
- [ ] **Step 2: Run test, verify it fails** — Run: `cd backend && pytest tests/test_auth.py -v`. Expected: FAIL.
- [ ] **Step 3: Implement** register (validate at least one identifier, hash password, create user, catch unique violation → 409), login (look up by email or phone from `identifier`, verify password), refresh (decode refresh token → new pair).
- [ ] **Step 4: Run test, verify it passes** — Run: `cd backend && pytest tests/test_auth.py -v`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add backend && git commit -m "feat(backend): register, login, refresh auth endpoints"`

---

### Task 5: Auth — phone OTP request and verify

**Files:**
- Create: `backend/app/otp.py`
- Modify: `backend/app/models.py` (add `OtpCode` model + migration `0002_otp.py`), `backend/app/auth.py` (OTP routes)
- Test: `backend/tests/test_otp.py`

**Interfaces:**
- Consumes: Task 4 schemas/security.
- Produces: `OtpCode(id, phone, code_hash, expires_at, consumed: bool)`; an `SmsSender` protocol with `send(phone: str, text: str) -> None` and a `ConsoleSmsSender` default; `POST /auth/otp/request {phone}` (200, sends code, creates/updates user if new), `POST /auth/otp/verify {phone, code} -> TokenPair`. `SmsSender` is injected via FastAPI dependency so tests substitute a recording fake.

- [ ] **Step 1: Write the failing test** — `test_otp.py`: `test_request_sends_code_and_stores_hash` (fake sender records one message); `test_verify_correct_code_returns_tokens`; `test_verify_wrong_code_401`; `test_verify_expired_code_400`; `test_code_single_use` (second verify fails).
- [ ] **Step 2: Run test, verify it fails** — Run: `cd backend && pytest tests/test_otp.py -v`. Expected: FAIL.
- [ ] **Step 3: Implement** OTP generation (store hash, set `expires_at` from `otp_ttl_min`), request route (ensure user exists by phone, send code via injected sender), verify route (match non-expired non-consumed code, mark consumed, issue tokens).
- [ ] **Step 4: Run test, verify it passes** — Run: `cd backend && pytest tests/test_otp.py -v`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add backend && git commit -m "feat(backend): phone OTP request and verify"`

---

### Task 6: Current-user dependency and profile (/me)

**Files:**
- Create: `backend/app/deps.py`
- Modify: `backend/app/auth.py` or new `backend/app/users.py` (me routes), `backend/app/main.py`
- Test: `backend/tests/test_me.py`

**Interfaces:**
- Consumes: Task 3 decode, Task 2 User.
- Produces: `get_current_user(...) -> User` dependency (reads `Authorization: Bearer`, 401 on missing/invalid); `GET /me -> UserOut`; `PATCH /me {display_name?, currency?, theme?} -> UserOut` (validates currency in the allowed set and theme in `light|dark|system`).

- [ ] **Step 1: Write the failing test** — `test_me.py`: `test_me_requires_auth_401`; `test_me_returns_profile`; `test_patch_me_updates_currency_and_theme`; `test_patch_me_rejects_invalid_currency_422`.
- [ ] **Step 2: Run test, verify it fails** — Run: `cd backend && pytest tests/test_me.py -v`. Expected: FAIL.
- [ ] **Step 3: Implement** the dependency and the two routes.
- [ ] **Step 4: Run test, verify it passes** — Run: `cd backend && pytest tests/test_me.py -v`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add backend && git commit -m "feat(backend): current-user dependency and /me profile"`

---

### Task 7: Categories — defaults, CRUD, and uncategorized fallback

**Files:**
- Create: `backend/app/categories.py`, `backend/app/seed.py`
- Modify: `backend/app/main.py`
- Test: `backend/tests/test_categories.py`

**Interfaces:**
- Consumes: Task 6 `get_current_user`.
- Produces: `DEFAULT_CATEGORIES: list[dict]` (name, image_key, color_key, kind) — the predefined set with playful image keys (e.g. groceries, dining, transport, housing, bills, shopping, health, entertainment, salary, gift). `seed_default_categories(db)` ensures system categories (`user_id = null`) exist, including one `name="دسته‌بندی‌نشده"` (uncategorized) fallback. Router `/categories`: `GET` (system defaults + caller's own), `POST {name, image_key, color_key, kind} -> CategoryOut`, `PATCH /{id}`, `DELETE /{id}` (only own; on delete, reassign that category's transactions to the uncategorized fallback).

- [ ] **Step 1: Write the failing test** — `test_categories.py`: `test_list_returns_seeded_defaults`; `test_create_custom_category`; `test_cannot_edit_system_category_403`; `test_delete_own_category_reassigns_transactions_to_uncategorized`.
- [ ] **Step 2: Run test, verify it fails** — Run: `cd backend && pytest tests/test_categories.py -v`. Expected: FAIL.
- [ ] **Step 3: Implement** seed data + routes with ownership checks and the reassign-on-delete behavior.
- [ ] **Step 4: Run test, verify it passes** — Run: `cd backend && pytest tests/test_categories.py -v`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add backend && git commit -m "feat(backend): categories with defaults, CRUD, uncategorized fallback"`

---

### Task 8: Transactions — CRUD with filters and pagination

**Files:**
- Create: `backend/app/transactions.py`
- Modify: `backend/app/schemas.py`, `backend/app/main.py`
- Test: `backend/tests/test_transactions.py`

**Interfaces:**
- Consumes: Task 6 auth, Task 7 categories.
- Produces: `TransactionIn(type, amount: int, category_id: int|None, occurred_on: date, note: str|None)` with `amount > 0` validation; `TransactionOut(...)`; router `/transactions`: `POST -> TransactionOut`, `GET -> {items, total}` with query params `from`, `to`, `category_id`, `type`, `limit`, `offset` (newest first), `PATCH /{id}`, `DELETE /{id}` (own only).

- [ ] **Step 1: Write the failing test** — `test_transactions.py`: `test_create_and_get_transaction`; `test_amount_must_be_positive_422` (0 and -1); `test_list_filters_by_category_and_date_range`; `test_list_pagination`; `test_cannot_access_other_users_transaction_404`.
- [ ] **Step 2: Run test, verify it fails** — Run: `cd backend && pytest tests/test_transactions.py -v`. Expected: FAIL.
- [ ] **Step 3: Implement** the CRUD + filtered/paginated list scoped to the current user.
- [ ] **Step 4: Run test, verify it passes** — Run: `cd backend && pytest tests/test_transactions.py -v`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add backend && git commit -m "feat(backend): transaction CRUD with filters and pagination"`

---

### Task 9: Summary endpoint

**Files:**
- Create: `backend/app/summary.py`
- Modify: `backend/app/main.py`
- Test: `backend/tests/test_summary.py`

**Interfaces:**
- Consumes: Task 8 transactions.
- Produces: `GET /summary?from=&to= -> SummaryOut` where `SummaryOut(income: int, expense: int, net: int, by_category: list[{category_id, name, image_key, color_key, amount}], by_day: list[{day: date, income: int, expense: int}])`. Amounts are minor-unit ints. `by_day` lets the frontend bucket into Jalali months for the trend chart (keeping the backend calendar-agnostic).

- [ ] **Step 1: Write the failing test** — `test_summary.py`: `test_summary_totals_and_net`; `test_summary_by_category_only_expenses_grouped`; `test_summary_by_day_buckets`; `test_summary_respects_date_range`.
- [ ] **Step 2: Run test, verify it fails** — Run: `cd backend && pytest tests/test_summary.py -v`. Expected: FAIL.
- [ ] **Step 3: Implement** aggregation queries for totals, per-category, and per-day within `[from, to]`.
- [ ] **Step 4: Run test, verify it passes** — Run: `cd backend && pytest tests/test_summary.py -v`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add backend && git commit -m "feat(backend): summary endpoint (totals, by_category, by_day)"`

---

### Task 10: Frontend scaffold (Vite + TS + Tailwind + RTL + i18n shell)

**Files:**
- Create: `frontend/package.json`, `frontend/vite.config.ts`, `frontend/tsconfig.json`, `frontend/tailwind.config.ts`, `frontend/index.html` (`<html dir="rtl" lang="fa">`), `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/i18n.ts`, `frontend/src/locales/fa.json`, `frontend/vitest.config.ts`, `frontend/src/test/setup.ts`
- Test: `frontend/src/App.test.tsx`

**Interfaces:**
- Produces: a running Vite app whose root renders RTL with Persian text from i18n; Vitest + React Testing Library configured.

- [ ] **Step 1: Write the failing test** — `App.test.tsx::renders_app_title_in_persian`: render `<App/>`, assert the Persian app title appears and the document/root direction is `rtl`.
- [ ] **Step 2: Run test, verify it fails** — Run: `cd frontend && npx vitest run src/App.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** the scaffold: Tailwind configured, i18n initialized with `fa` resources, `App` rendering the title; install deps.
- [ ] **Step 4: Run test, verify it passes** — Run: `cd frontend && npx vitest run src/App.test.tsx`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add frontend && git commit -m "feat(frontend): Vite+TS+Tailwind+RTL+i18n scaffold"`

---

### Task 11: Design tokens and theming (light/dark)

**Files:**
- Create: `frontend/src/theme/tokens.css`, `frontend/src/theme/ThemeProvider.tsx`, `frontend/src/theme/useTheme.ts`
- Modify: `frontend/tailwind.config.ts` (map CSS vars to Tailwind colors), `frontend/src/main.tsx` (wrap in ThemeProvider)
- Test: `frontend/src/theme/ThemeProvider.test.tsx`

**Interfaces:**
- Produces: CSS custom properties for the palette (soft neutral surfaces; pastel accents green/lilac/coral/blue; radii, shadows, spacing) with `:root` (light) and `[data-theme="dark"]` (dark) sets derived from the reference image. `ThemeProvider` applies `light|dark|system` and persists choice; `useTheme() -> {theme, setTheme, resolved}`.

- [ ] **Step 1: Write the failing test** — `ThemeProvider.test.tsx`: `sets_data_theme_attribute_when_dark_selected`; `respects_system_preference_when_system`.
- [ ] **Step 2: Run test, verify it fails** — Run: `cd frontend && npx vitest run src/theme`. Expected: FAIL.
- [ ] **Step 3: Implement** tokens + provider + hook; wire Tailwind to the CSS vars.
- [ ] **Step 4: Run test, verify it passes** — Run: `cd frontend && npx vitest run src/theme`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add frontend && git commit -m "feat(frontend): design tokens and light/dark theming"`

---

### Task 12: Money and Jalali date formatting utilities

**Files:**
- Create: `frontend/src/lib/currency.ts`, `frontend/src/lib/dates.ts`
- Test: `frontend/src/lib/currency.test.ts`, `frontend/src/lib/dates.test.ts`

**Interfaces:**
- Produces: `CURRENCIES` map (code → {minorUnits, symbol/label}); `formatMoney(minor: number, code: CurrencyCode) -> string` (Persian digits; 0 decimals for IRR/TOMAN, 2 for CAD/USD; grouping); `toMinor(input: string, code) -> number` and `fromMinor(minor, code) -> number`; `toJalali(iso: string) -> string` (Persian-digit Shamsi date), `jalaliMonthKey(iso) -> string`, `formatJalaliMonth(key) -> string`.

- [ ] **Step 1: Write the failing test** — `currency.test.ts`: format `0` and a large value for each currency (IRR/TOMAN no decimals, CAD/USD two), asserting Persian digits and grouping; `toMinor`/`fromMinor` round-trip. `dates.test.ts`: a known Gregorian ISO date converts to the expected Jalali string with Persian digits; `jalaliMonthKey` groups two dates in the same Jalali month identically.
- [ ] **Step 2: Run test, verify it fails** — Run: `cd frontend && npx vitest run src/lib`. Expected: FAIL.
- [ ] **Step 3: Implement** using Intl where helpful plus a Persian-digit mapper, and dayjs + jalali plugin for dates.
- [ ] **Step 4: Run test, verify it passes** — Run: `cd frontend && npx vitest run src/lib`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add frontend && git commit -m "feat(frontend): currency and Jalali date formatting utils"`

---

### Task 13: API client and typed endpoints

**Files:**
- Create: `frontend/src/api/client.ts`, `frontend/src/api/types.ts`, `frontend/src/api/auth.ts`, `frontend/src/api/transactions.ts`, `frontend/src/api/categories.ts`, `frontend/src/api/summary.ts`, `frontend/src/auth/tokenStore.ts`
- Test: `frontend/src/api/client.test.ts`

**Interfaces:**
- Produces: a `fetch` wrapper that attaches the bearer token, parses JSON, throws a typed `ApiError` on non-2xx, and refreshes the access token once on 401 then retries; `tokenStore` (get/set/clear access+refresh in localStorage); typed functions mirroring the backend (`register`, `login`, `requestOtp`, `verifyOtp`, `getMe`, `patchMe`, `listTransactions`, `createTransaction`, …, `getSummary`). TS types mirror the Pydantic schemas from Tasks 4–9.

- [ ] **Step 1: Write the failing test** — `client.test.ts` (mock fetch): `attaches_bearer_token`; `throws_ApiError_on_4xx`; `refreshes_once_on_401_then_retries`.
- [ ] **Step 2: Run test, verify it fails** — Run: `cd frontend && npx vitest run src/api`. Expected: FAIL.
- [ ] **Step 3: Implement** client, token store, and typed endpoint modules.
- [ ] **Step 4: Run test, verify it passes** — Run: `cd frontend && npx vitest run src/api`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add frontend && git commit -m "feat(frontend): typed API client with token refresh"`

---

### Task 14: Auth context and screens (login / register / OTP)

**Files:**
- Create: `frontend/src/auth/AuthProvider.tsx`, `frontend/src/auth/useAuth.ts`, `frontend/src/pages/Login.tsx`, `frontend/src/pages/Register.tsx`, `frontend/src/pages/OtpLogin.tsx`
- Test: `frontend/src/auth/AuthProvider.test.tsx`, `frontend/src/pages/Login.test.tsx`
- Modify: `frontend/src/locales/fa.json`

**Interfaces:**
- Consumes: Task 13 auth API + token store.
- Produces: `AuthProvider` exposing `useAuth() -> {user, login, register, requestOtp, verifyOtp, logout, isAuthenticated, loading}`; three Persian, RTL screens. Login accepts email-or-phone + password with a link to OTP login; Register collects identifier(s) + password; OtpLogin is a two-step phone → code flow.

- [ ] **Step 1: Write the failing test** — `AuthProvider.test.tsx`: `login_stores_tokens_and_sets_user` (mock API). `Login.test.tsx`: `submitting_valid_credentials_calls_login`; `shows_error_on_invalid_credentials`.
- [ ] **Step 2: Run test, verify it fails** — Run: `cd frontend && npx vitest run src/auth src/pages/Login.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** provider/hook and the three screens with form validation and error display.
- [ ] **Step 4: Run test, verify it passes** — Run: `cd frontend && npx vitest run src/auth src/pages/Login.test.tsx`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add frontend && git commit -m "feat(frontend): auth context and login/register/OTP screens"`

---

### Task 15: App shell, routing, and protected routes

**Files:**
- Create: `frontend/src/app/Router.tsx`, `frontend/src/app/AppShell.tsx`, `frontend/src/app/BottomNav.tsx`, `frontend/src/app/RequireAuth.tsx`
- Modify: `frontend/src/App.tsx`
- Test: `frontend/src/app/RequireAuth.test.tsx`

**Interfaces:**
- Consumes: Task 14 `useAuth`.
- Produces: react-router routes for `/login`, `/register`, `/otp`, and protected `/` (home), `/transactions`, `/insights`, `/settings`; `RequireAuth` redirects unauthenticated users to `/login`; `AppShell` renders the RTL layout with an iconic bottom/side nav and the prominent add-transaction "+" trigger.

- [ ] **Step 1: Write the failing test** — `RequireAuth.test.tsx`: `redirects_to_login_when_unauthenticated`; `renders_children_when_authenticated`.
- [ ] **Step 2: Run test, verify it fails** — Run: `cd frontend && npx vitest run src/app`. Expected: FAIL.
- [ ] **Step 3: Implement** router, shell, nav, and guard.
- [ ] **Step 4: Run test, verify it passes** — Run: `cd frontend && npx vitest run src/app`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add frontend && git commit -m "feat(frontend): app shell, routing, protected routes"`

---

### Task 16: Add-transaction sheet

**Files:**
- Create: `frontend/src/features/transactions/AddTransactionSheet.tsx`, `frontend/src/features/transactions/CategoryPicker.tsx`, `frontend/src/features/categories/useCategories.ts`
- Test: `frontend/src/features/transactions/AddTransactionSheet.test.tsx`
- Modify: `frontend/src/locales/fa.json`

**Interfaces:**
- Consumes: Task 12 currency utils, Task 13 transactions/categories API.
- Produces: a modal/sheet with a large numeric amount entry (converted to minor units via `toMinor`), income/expense toggle, icon-grid `CategoryPicker` (filtered by selected kind), Jalali date picker (defaults to today), optional note, and a save action that calls `createTransaction`. Blocks non-positive amounts before submit.

- [ ] **Step 1: Write the failing test** — `AddTransactionSheet.test.tsx`: `submits_minor_unit_amount_and_selected_category` (mock API; enter amount, pick category, save → create called with correct minor-unit int and `category_id`); `blocks_zero_or_negative_amount` (save disabled / error, API not called).
- [ ] **Step 2: Run test, verify it fails** — Run: `cd frontend && npx vitest run src/features/transactions/AddTransactionSheet.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** the sheet, picker, and categories hook.
- [ ] **Step 4: Run test, verify it passes** — Run: `cd frontend && npx vitest run src/features/transactions/AddTransactionSheet.test.tsx`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add frontend && git commit -m "feat(frontend): add-transaction sheet with category picker"`

---

### Task 17: Home dashboard (summary + charts)

**Files:**
- Create: `frontend/src/pages/Home.tsx`, `frontend/src/features/summary/SummaryCards.tsx`, `frontend/src/features/summary/SpendingDonut.tsx`, `frontend/src/features/summary/TrendBars.tsx`, `frontend/src/features/summary/useSummary.ts`
- Test: `frontend/src/features/summary/SummaryCards.test.tsx`, `frontend/src/features/summary/TrendBars.test.tsx`
- Modify: `frontend/src/locales/fa.json`

**Interfaces:**
- Consumes: Task 9 summary API, Task 12 formatters.
- Produces: `useSummary(range)` fetching `/summary`; `SummaryCards` showing income/expense/net formatted in the user's currency; `SpendingDonut` (Recharts) of `by_category`; `TrendBars` that buckets `by_day` into Jalali months via `jalaliMonthKey` and shows income vs expense; `Home` composing these plus recent transactions and the "+" trigger. Empty states when there's no data.

- [ ] **Step 1: Write the failing test** — `SummaryCards.test.tsx`: `renders_net_in_user_currency` (given summary + currency, shows expected Persian-formatted net). `TrendBars.test.tsx`: `buckets_by_day_into_jalali_months` (two days in one Jalali month collapse to one bar).
- [ ] **Step 2: Run test, verify it fails** — Run: `cd frontend && npx vitest run src/features/summary`. Expected: FAIL.
- [ ] **Step 3: Implement** the hook, cards, charts, and Home composition.
- [ ] **Step 4: Run test, verify it passes** — Run: `cd frontend && npx vitest run src/features/summary`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add frontend && git commit -m "feat(frontend): home dashboard with summary cards and charts"`

---

### Task 18: Transactions list screen

**Files:**
- Create: `frontend/src/pages/Transactions.tsx`, `frontend/src/features/transactions/TransactionList.tsx`, `frontend/src/features/transactions/TransactionFilters.tsx`
- Test: `frontend/src/features/transactions/TransactionList.test.tsx`
- Modify: `frontend/src/locales/fa.json`

**Interfaces:**
- Consumes: Task 13 transactions API, Task 12 formatters.
- Produces: a list grouped by Jalali date with category image, amount (red for expense / green for income), and note; `TransactionFilters` for category + date range feeding the API query; edit/delete actions reusing the add sheet in edit mode.

- [ ] **Step 1: Write the failing test** — `TransactionList.test.tsx`: `groups_items_by_jalali_date`; `applying_category_filter_refetches_with_param` (mock API).
- [ ] **Step 2: Run test, verify it fails** — Run: `cd frontend && npx vitest run src/features/transactions/TransactionList.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** list, grouping, and filters.
- [ ] **Step 4: Run test, verify it passes** — Run: `cd frontend && npx vitest run src/features/transactions/TransactionList.test.tsx`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add frontend && git commit -m "feat(frontend): transactions list with filters"`

---

### Task 19: Insights screen

**Files:**
- Create: `frontend/src/pages/Insights.tsx`, `frontend/src/features/insights/CategoryBreakdown.tsx`, `frontend/src/features/insights/RangePicker.tsx`
- Test: `frontend/src/features/insights/CategoryBreakdown.test.tsx`
- Modify: `frontend/src/locales/fa.json`

**Interfaces:**
- Consumes: Task 9 summary API, Task 12 formatters.
- Produces: a deeper breakdown over a chosen Jalali range — per-category totals with share percentages and the donut/bar views, plus a `RangePicker` (this month / last month / custom Jalali range).

- [ ] **Step 1: Write the failing test** — `CategoryBreakdown.test.tsx`: `shows_category_shares_summing_to_100`; `changing_range_refetches_summary`.
- [ ] **Step 2: Run test, verify it fails** — Run: `cd frontend && npx vitest run src/features/insights`. Expected: FAIL.
- [ ] **Step 3: Implement** the breakdown and range picker.
- [ ] **Step 4: Run test, verify it passes** — Run: `cd frontend && npx vitest run src/features/insights`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add frontend && git commit -m "feat(frontend): insights screen"`

---

### Task 20: Settings screen (currency, theme, language, manage categories)

**Files:**
- Create: `frontend/src/pages/Settings.tsx`, `frontend/src/features/categories/ManageCategories.tsx`
- Test: `frontend/src/pages/Settings.test.tsx`
- Modify: `frontend/src/locales/fa.json`

**Interfaces:**
- Consumes: Task 13 `patchMe` + categories API, Task 11 `useTheme`.
- Produces: currency selector (IRR default, TOMAN, CAD, USD) persisting via `patchMe`; theme toggle (light/dark/system); a sound on/off toggle; and `ManageCategories` (add/edit/delete custom categories with image + color selection).

- [ ] **Step 1: Write the failing test** — `Settings.test.tsx`: `changing_currency_calls_patch_me`; `toggling_theme_updates_resolved_theme`.
- [ ] **Step 2: Run test, verify it fails** — Run: `cd frontend && npx vitest run src/pages/Settings.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** the settings screen and category management.
- [ ] **Step 4: Run test, verify it passes** — Run: `cd frontend && npx vitest run src/pages/Settings.test.tsx`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add frontend && git commit -m "feat(frontend): settings and category management"`

---

### Task 21: Motion presets and sound cues (Apple-like polish)

**Files:**
- Create: `frontend/src/motion/presets.ts`, `frontend/src/motion/MotionConfig.tsx`, `frontend/src/sound/useSound.ts`, `frontend/src/sound/SoundProvider.tsx`
- Modify: key components (sheet, cards, nav, save action) to use presets/cues
- Test: `frontend/src/motion/presets.test.ts`, `frontend/src/sound/useSound.test.ts`

**Interfaces:**
- Consumes: Task 11 theme, Task 20 sound toggle.
- Produces: Framer Motion spring presets (card entrance, sheet present/dismiss, number count-up, tab transition) that collapse to no-op when `prefers-reduced-motion` is set; `useSound()` returning `play(name)` that is silent when muted (default) and respects the user's sound toggle; Howler-backed cues for add/success/toggle.

- [ ] **Step 1: Write the failing test** — `presets.test.ts`: `returns_reduced_variants_when_prefers_reduced_motion`. `useSound.test.ts`: `does_not_play_when_muted`; `plays_when_enabled` (mock Howler).
- [ ] **Step 2: Run test, verify it fails** — Run: `cd frontend && npx vitest run src/motion src/sound`. Expected: FAIL.
- [ ] **Step 3: Implement** presets, sound provider/hook, and apply them to the key components.
- [ ] **Step 4: Run test, verify it passes** — Run: `cd frontend && npx vitest run src/motion src/sound`. Expected: PASS.
- [ ] **Step 5: Commit** — `git add frontend && git commit -m "feat(frontend): motion presets and sound cues with reduced-motion/mute"`

---

## Notes for the executor

- Run the backend test suite (`cd backend && pytest`) after Tasks 1–9 and the frontend suite (`cd frontend && npx vitest run`) after Tasks 10–21 to catch cross-task regressions.
- Seed default categories (Task 7) on app startup or via a one-off script so a fresh user immediately sees the predefined, image-backed categories.
- The friends / shared-expenses feature is explicitly out of scope here (see spec); do not build it. The data model leaves room for it.
