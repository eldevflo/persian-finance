---
name: finance-backend
description: Use when working on the Persian finance app's FastAPI backend under backend/ — adding or changing API endpoints, SQLAlchemy models, auth (password/OTP/JWT), categories, transactions, summaries, migrations, or backend tests. Covers the layout, conventions, how to run and test it, and the gotchas.
---

# Persian Finance App — Backend

FastAPI + SQLAlchemy 2.0 + Pydantic v2 service under `backend/`. JSON API for a
Persian personal finance app (auth, categories, transactions, summaries).
Spec: `docs/superpowers/specs/2026-12-25-persian-finance-app-design.md`.

## Running & testing

- Deps live in `backend/.venv`. **Always run pytest from `backend/`**, not the
  repo root — running from the repo root breaks imports/paths and produces
  spurious SQLAlchemy errors:
  ```
  cd backend && .venv/bin/pytest -q
  ```
- Run the dev server: `cd backend && .venv/bin/uvicorn app.main:app --reload`.
- Migrations: `cd backend && .venv/bin/alembic upgrade head`. Add a new revision
  after model changes (current head: `0004`). Tests build the schema from
  `Base.metadata` (not alembic), so also keep migrations in sync by hand.
- The app auto-runs `alembic upgrade head` on startup (lifespan → `db_migrate.run_migrations`,
  using `settings.database_url`), so a running server self-updates its schema. Gated by
  `settings.run_migrations_on_startup` (default True); conftest sets it False so the
  hook doesn't touch the dev DB during tests. `tests/test_migrations.py` guards against
  model/migration drift by applying the chain to a fresh DB and checking every model column.

## Layout (`backend/app/`)

- `config.py` — `Settings` (pydantic-settings): `database_url`, `jwt_secret`,
  `jwt_access_ttl_min`, `jwt_refresh_ttl_days`, `otp_ttl_min`. `settings` singleton.
- `db.py` — `Base`, `engine`, `SessionLocal`, `get_db` dependency.
- `models.py` — `User`, `Category`, `Transaction`, `RecurringExpense`, `OtpCode`.
  **`main.py` must import `models`** so `Base.metadata` is populated before `create_all`.
- `security.py` — `hash_password`/`verify_password` (bcrypt), `create_access_token`/
  `create_refresh_token`/`decode_token` (jose, HS256, `type` claim access|refresh).
- `otp.py` — `SmsSender` protocol, `ConsoleSmsSender`, `get_sms_sender` dependency
  (override in tests), `generate_otp_code` (uses `secrets` — keep it a CSPRNG),
  SHA-256 hash/verify.
- `deps.py` — `get_current_user` (Bearer header; only `type == "access"`; 401 paths).
- `auth.py` — `/auth` router: register(201)/login/refresh/otp/request/otp/verify.
  `_make_pair(user_id)` builds a `TokenPair`; JWT `sub` = `str(user.id)`.
- `users.py` — `GET`/`PATCH /me`.
- `categories.py` — `/categories` CRUD + catalog endpoint. `seed.py` — `DEFAULT_CATEGORIES` +
  `seed_default_categories(db)` (idempotent); uncategorized fallback is named
  exactly `دسته‌بندی‌نشده`.
- `users.py` — `GET`/`PATCH /me`, `POST /onboarding`, and `POST /me/income/sync` (see Onboarding & income below).
- `transactions.py` — `/transactions` CRUD with filters + pagination.
- `recurring_expenses.py` — `/recurring-expenses` CRUD + `GET /due`,
  `POST /{id}/confirm`, `POST /{id}/skip`. See Recurring expenses below.
- `recurrence.py` — pure monthly date math (`next_occurrence`, `advance_month`)
  with day-of-month clamping (e.g. the 31st → Feb 28). No external deps.
- `summary.py` — `GET /summary?from=&to=`.
- `schemas.py` — all Pydantic models. Output models use
  `model_config = {"from_attributes": True}`.

## Conventions

- **Money:** amounts are **integers in the currency's minor unit**; transaction
  `amount` must be `> 0` (`Field(gt=0)` → 422). Currency is display-only, per-user
  (`IRR` default, plus `TOMAN`/`CAD`/`USD`); the backend does not convert.
- **Dates:** `occurred_on` is a Gregorian ISO date. Keep the backend
  calendar-agnostic — Jalali conversion is the frontend's job. `summary.by_day`
  returns Gregorian days for the frontend to bucket.
- **`from` is a Python keyword** — use `Query(alias="from")` for date-range params.
- **Ownership:** scope every query to `current_user.id`; return 404 (not 403) when
  acting on another user's transaction. For categories, system rows have
  `user_id IS NULL` and are read-only (editing/deleting → 403); deleting a user
  category reassigns its transactions to the uncategorized fallback.
- Put validation in Pydantic schemas (`Literal`, `Field(gt=0)`) so bad input is 422.

## Onboarding & income (`migration 0003_onboarding`)

### User model additions

`User` has three new fields:
- `monthly_income: int | None` — recurring monthly income in minor units (None when not set).
- `income_month_key: str | None` — the last Jalali month key an income Transaction was
  generated for, formatted `"YYYY-M"` (e.g. `"1403-9"`). Used as the idempotency key
  so a re-sync never creates a second row for the same month, and a deleted row is
  not resurrected.
- `onboarding_completed: bool` — default `False`; set to `True` after `POST /onboarding`.

`UserOut` exposes `monthly_income` and `onboarding_completed`. **`income_month_key` is
internal and NOT part of `UserOut`.**

### `/categories` behavior change

After onboarding, `GET /categories` returns the caller's **own** categories (those
with `user_id == current_user.id`) plus only the system fallback `دسته‌بندی‌نشده`.
It no longer returns the full set of global default categories.

### `GET /categories/catalog`

Returns the system default categories **excluding** the fallback `دسته‌بندی‌نشده`.
This is the pick-list for the onboarding wizard and is public to any authenticated
user regardless of onboarding status.

### `POST /onboarding`

Atomic, idempotent: if `onboarding_completed` is already `True` it is a no-op (200).
Otherwise it:
1. Copies the picked catalog categories (by id) + any client-supplied custom categories
   into user-owned `Category` rows.
2. Saves `monthly_income` (normalised: `0` → `None`).
3. Auto-adds the salary category `حقوق و دستمزد` if income is set but no income-kind
   category was included in the picks.
4. Sets `onboarding_completed = True`.

### `POST /me/income/sync`

Body: `{month_key: str, occurred_on: str}`.  
Creates exactly one recurring income `Transaction` for the Jalali month identified by
`month_key`. Idempotent: if `user.income_month_key == month_key` the endpoint does
nothing and returns 200. Only updates `income_month_key` after the row is inserted.

**The backend stays fully Gregorian.** The client is responsible for computing
`month_key` (e.g. `"1403-9"`) and `occurred_on` (the Gregorian ISO date of the
first day of that Jalali month) before calling this endpoint.

## Recurring expenses (`migration 0004_recurring_expenses`)

Templates that nudge the user **in-app** when a cycle is due. **No scheduler** —
"due" is computed on demand from a stored `next_due_on` date pointer.

- `RecurringExpense`: `name`, `type` (income|expense), `amount` (minor units),
  `category_id`, `frequency` (only `"monthly"` today; column kept for future),
  `day_of_month` (1–31), `next_due_on`, `active`. `Transaction` gains a nullable
  `recurring_expense_id` (SET NULL) marking the template a logged item came from.
- Flow: `GET /recurring-expenses/due` returns active templates with
  `next_due_on <= today` (as `DueRecurringOut`, `due_on` mirrors `next_due_on`).
  `POST /{id}/confirm` creates a `Transaction` from the template (body fields
  override; `occurred_on` defaults to `next_due_on`, `note` to `name`) **and**
  advances `next_due_on` via `advance_month`, in one commit. `POST /{id}/skip`
  advances without creating. Both advance one cycle, so missed months are caught
  up one nudge at a time (oldest first).
- `recurrence.py` is pure + unit-tested (`tests/test_recurrence.py`); clamps
  `day_of_month` to each month's length. Router tests in
  `tests/test_recurring_expenses.py`.

## Testing conventions

- `conftest.py` provides `client`/`db_session` with **per-test transaction
  isolation** (SQLite in-memory + StaticPool + `isolation_level=None` + explicit
  BEGIN + `begin_nested` savepoint + `after_transaction_end` restart listener).
  Because of this you can reuse fixed identifiers (emails/phones) across tests.
  Do not "simplify" this fixture — a naive rollback leaks rows between tests.
- To authenticate in a test: `POST /auth/register`, then send the returned
  `access_token` as `Authorization: Bearer <token>`.
- Tests that touch categories seed via an autouse fixture calling
  `seed_default_categories(db_session)` (the lifespan seed can't reach the test's
  rolled-back connection).
- TDD: write the failing test, confirm RED, implement, confirm GREEN. The
  Starlette `httpx`/TestClient deprecation warning is pre-existing/cosmetic.

## Known deferred items

See the plan's SDD ledger "Deferred minors" and
`docs/superpowers/plans/2026-12-25-persian-finance-app.md`: no OTP rate-limiting,
transaction `category_id` not validated for existence/ownership, a few unused
imports/constants, English null-category placeholder in `/summary`.
