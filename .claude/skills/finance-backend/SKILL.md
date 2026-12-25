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
  after model changes (current head: `0002`). Tests build the schema from
  `Base.metadata` (not alembic), so also keep migrations in sync by hand.

## Layout (`backend/app/`)

- `config.py` — `Settings` (pydantic-settings): `database_url`, `jwt_secret`,
  `jwt_access_ttl_min`, `jwt_refresh_ttl_days`, `otp_ttl_min`. `settings` singleton.
- `db.py` — `Base`, `engine`, `SessionLocal`, `get_db` dependency.
- `models.py` — `User`, `Category`, `Transaction`, `OtpCode`. **`main.py` must
  import `models`** so `Base.metadata` is populated before `create_all`.
- `security.py` — `hash_password`/`verify_password` (bcrypt), `create_access_token`/
  `create_refresh_token`/`decode_token` (jose, HS256, `type` claim access|refresh).
- `otp.py` — `SmsSender` protocol, `ConsoleSmsSender`, `get_sms_sender` dependency
  (override in tests), `generate_otp_code` (uses `secrets` — keep it a CSPRNG),
  SHA-256 hash/verify.
- `deps.py` — `get_current_user` (Bearer header; only `type == "access"`; 401 paths).
- `auth.py` — `/auth` router: register(201)/login/refresh/otp/request/otp/verify.
  `_make_pair(user_id)` builds a `TokenPair`; JWT `sub` = `str(user.id)`.
- `users.py` — `GET`/`PATCH /me`.
- `categories.py` — `/categories` CRUD. `seed.py` — `DEFAULT_CATEGORIES` +
  `seed_default_categories(db)` (idempotent); uncategorized fallback is named
  exactly `دسته‌بندی‌نشده`.
- `transactions.py` — `/transactions` CRUD with filters + pagination.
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
