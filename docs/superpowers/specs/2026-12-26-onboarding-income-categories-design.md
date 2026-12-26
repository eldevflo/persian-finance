# First-run onboarding: regular income + category selection

**Date:** 2026-12-26
**Status:** Draft for approval
**Related:** `docs/superpowers/specs/2026-12-25-persian-finance-app-design.md`

## Intent and why

New users currently land on an empty Home the instant they register, with the
same 10 global default categories every other user has and no sense of their
monthly money. We want the first run to do two things:

1. **Capture a regular monthly income** — a figure the app stores, shows on
   Home as a reference, and uses to automatically log an income transaction
   each month, so recurring salary isn't re-entered by hand.
2. **Let the user curate their categories** — pick from the common catalog and
   add their own, ending up with *only* the categories they chose (not the
   full global set). They can add more later in Manage Categories.

The "why": the app should feel personal and populated from the first screen,
and recurring income shouldn't be manual busywork.

## Goals

- A two-step onboarding wizard shown once, after a user's first sign-up
  (password **or** OTP), before they reach the app.
- Step 1: enter a regular monthly income (optional).
- Step 2: pick common categories and/or add custom ones; the result becomes the
  user's own category set.
- Regular income shown on Home as a reference number.
- An income transaction auto-created each Jalali month equal to the regular
  income, counting toward income/net totals like any other transaction.
- Onboarding state tracked so the wizard shows exactly once and returning,
  onboarded users never see it.

## Non-goals / anti-goals

- **Not** full budgets or savings goals (explicitly deferred in the v1 spec).
- **Not** a background scheduler/cron — generation is client-triggered and
  idempotent (this stack has no worker).
- **Not** back-filling income for months the user never opened the app; only
  the current month is topped up on visit.
- **Not** editing regular income in Settings in this pass (the field lives on
  the user, so a later Settings control is a small follow-up — out of scope
  here).
- **Anti-goal:** an onboarding that blocks or annoys — income must be
  skippable, and the wizard must never reappear for an onboarded user.

## Constraints

- Stack: React + Vite + TS frontend; FastAPI + SQLAlchemy + Postgres backend
  (SQLite in tests). Alembic migrations.
- **Jalali stays on the frontend.** The backend stores Gregorian `Date`s and
  has no Jalali library; Home already computes Jalali month ranges client-side
  with `jalaali-js`. The onboarding/income features keep that split — the
  frontend sends concrete month keys and ISO dates; the backend does no Jalali
  math.
- Money is stored as integer minor units everywhere (see
  `Transaction.amount`); regular income follows the same convention.
- RTL, Persian digits, i18n strings in the existing `react-i18next` setup.
- The system `دسته‌بندی‌نشده` (uncategorized) fallback category must remain
  system-level and reachable — `transactions`/`summary`/`categories` depend on
  it.
- Per project rule (`CLAUDE.md`): update the `finance-frontend` and
  `finance-backend` skills as part of this work.
- Per global rule: bugs get a failing test first; features get tests
  (TDD).

## Approaches considered

### Category model (the main fork — decided)

**A. Copy-on-pick (chosen).** Picking a catalog category copies its
name/image/color/kind into a new user-owned `Category` row. `GET /categories`
returns only the user's own rows plus the system fallback; the system defaults
become purely the picker's catalog, served by a new endpoint. Matches how
`ManageCategories` already treats ownership (you may only edit/delete your own).

**B. Enablement join table.** Keep system categories global and add a
`user_enabled_categories` join recording which defaults each user switched on.
Allows central edits to a shared default's icon/color, but adds a join model and
forces every category query and `ManageCategories` to juggle two kinds of
category. Rejected — its only upside (central edits to shared defaults) is not
something a personal-finance user needs.

### Income generation trigger (decided)

**Client-triggered idempotent sync (chosen).** The frontend, which owns Jalali
math, computes the current month key + its first-day ISO date and calls a sync
endpoint on app load. The backend creates the month's income row only if it
hasn't already for that month key (tracked on the user). No scheduler; deleting
a generated row won't resurrect it (we key off a stored month marker on the
user, not off row existence).

**Rejected:** folding generation into `GET /summary` (surprising side effect in
a read) and a backend scheduler (no worker in this stack).

## Decided design

### Data model (new migration `0003`)

Add to `User`:

- `monthly_income: BigInteger, nullable` — regular income in minor units;
  `NULL` means none set.
- `income_month_key: String, nullable` — the last Jalali month key
  (`"YYYY-MM"`, e.g. `"1404-10"`) an income row was generated for. Prevents
  duplicate monthly rows.
- `onboarding_completed: Boolean, not null, default False, server_default` —
  gates the wizard.

No change to `Category` or `Transaction` schemas (copy-on-pick reuses existing
`Category` rows; generated income is an ordinary `Transaction`).

### Backend endpoints

- `GET /me` / `UserOut`: add `monthly_income`, `onboarding_completed` (the
  frontend needs both to gate routing and render Home).
- `GET /categories/catalog` → `list[CategoryOut]`: the system catalog for the
  picker — system categories (`user_id IS NULL`) **excluding** the
  `دسته‌بندی‌نشده` fallback.
- `GET /categories` (changed): returns the caller's own categories **plus** the
  system fallback only — no longer the full global default set. This is the
  behavior change that makes "only the categories they picked" real, and it
  flows through `CategoryPicker`, `SpendingDonut`, `ManageCategories`, etc.
- `POST /onboarding` → `UserOut`, atomic. If the user is already onboarded it
  is a **no-op returning the current user** (friendlier than erroring on a
  retried finish). Body:
  ```
  {
    "monthly_income": int | null,
    "catalog_ids": [int],              # system catalog categories to copy
    "custom_categories": [CategoryCreate]  # user-authored, created in the same call
  }
  ```
  Server: validates each `catalog_ids` entry is a system catalog category
  (not the fallback); copies each into a user-owned row; creates each
  `custom_categories` row owned by the user; if `monthly_income` is set and the
  resulting set has no `income`-kind category, auto-adds the salary catalog
  category (`حقوق و دستمزد`) so generated income has a home; sets
  `monthly_income`; sets `onboarding_completed = True`. Does **not** itself
  create the first income transaction — that happens through the single
  generation path below.
- `POST /me/income/sync` → `UserOut` (or the created transaction), idempotent.
  Body: `{ "month_key": str, "occurred_on": date }`. If `monthly_income` is set
  and `income_month_key != month_key`, create one income `Transaction`
  (`type="income"`, `amount=monthly_income`, `occurred_on` = given first-day
  date, `category_id` = the user's first income-kind category or the fallback),
  then set `income_month_key = month_key`. Otherwise no-op. This is the **one**
  place income rows are generated, called by the frontend on each app load.

### Frontend

- **Routing gate.** New `/onboarding` route under `RequireAuth` but **outside**
  `AppShell` (full-screen, no bottom nav). A small guard forces an
  authenticated-but-not-onboarded user to `/onboarding`, and sends an already
  onboarded user who hits `/onboarding` back to `/`. Implemented as a
  `RequireOnboarded` wrapper around the `AppShell` route group, reading
  `user.onboarding_completed`.
- **Wizard** (`src/features/onboarding/`): two steps + finish.
  - Step 1 — regular income: a single amount input (Persian digits, minor-unit
    handling consistent with `AddTransactionSheet`). **Skippable** → leaves
    income unset.
  - Step 2 — categories: a grid of the catalog (`GET /categories/catalog`) with
    the defaults pre-selected, toggle on/off, plus an "add custom" affordance
    reusing the icon/color picker from `ManageCategories`. **Zero categories is
    allowed** — the user may finish with none and add them later; new
    transactions fall to the system fallback until they do.
  - Finish: one `POST /onboarding` with income + selected catalog ids + custom
    definitions → `refreshUser()` → navigate to `/`.
- **Income sync on load.** After auth, on Home mount (or in `AuthProvider`
  after `getMe`), call `POST /me/income/sync` with the current Jalali month key
  and first-day ISO date, then reload the summary/recent lists so the new row
  shows.
- **Home reference number.** When `user.monthly_income` is set, show it as a
  labelled reference (e.g. a pill/line under the header: "درآمد ماهانه") using
  `formatMoney` and respecting the existing hide-amounts toggle.
- **i18n.** Add Persian strings for the wizard, the income label, and category
  picker copy.

### Tests (TDD)

- Backend: migration applies; `POST /onboarding` copies catalog + customs, sets
  income/flag, auto-adds salary when income set with no income category, and is
  guarded against double-onboarding; `GET /categories` no longer returns global
  defaults but keeps the fallback; `GET /categories/catalog` excludes the
  fallback; `POST /me/income/sync` creates exactly one row per month key and
  no-ops on repeat / when income unset.
- Frontend: not-onboarded user is routed to the wizard; onboarded user is not;
  finishing posts the right payload and lands on Home; income sync fires on
  load; Home renders the reference number when set and hides it with the toggle.

## Left to the builder

- Exact wizard visuals/motion within the app's existing design system
  (`finance-frontend` skill) — layout, step transitions, progress affordance.
- Where precisely the sync call lives (Home mount vs `AuthProvider`); pick the
  one that avoids a double-fire and reloads summaries cleanly.
- Alembic `0003` mechanics and backfill of `onboarding_completed` for any
  existing rows (app is pre-launch; default `False` is acceptable — such users
  will simply see the wizard once).
- Return shape of `POST /me/income/sync` (updated user vs created transaction)
  — whichever makes the frontend reload simplest.
- Precise copy for Persian strings.
```
