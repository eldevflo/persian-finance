# First-run Onboarding (Income + Categories) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give new users a one-time two-step onboarding — regular monthly income (optional) and a curated category set — then show the income on Home and auto-log it each month.

**Architecture:** Add three columns to `User` and a migration. Change `GET /categories` to return only the caller's own categories plus the system fallback, and add a `/categories/catalog` endpoint feeding the picker. Add `POST /onboarding` (atomic: copy picked + custom categories, save income, flip a flag) and `POST /me/income/sync` (idempotent monthly income row, keyed by a stored Jalali month key). On the frontend, gate a `/onboarding` wizard behind an `onboarding_completed` flag, sync income on app load, and render the income reference on Home. Jalali math stays entirely on the frontend; the backend stays Gregorian.

**Tech Stack:** FastAPI + SQLAlchemy + Alembic + Pytest (backend); React + Vite + TS + react-i18next + react-router + Vitest/Testing-Library + jalaali-js (frontend).

**Spec:** `docs/superpowers/specs/2026-12-26-onboarding-income-categories-design.md`

## Global Constraints

- Money is stored as integer **minor units** everywhere (`monthly_income` follows `Transaction.amount`).
- **Jalali math lives only on the frontend.** The backend receives concrete `month_key` (`"YYYY-MM"`) strings and ISO `occurred_on` dates; it does no calendar conversion.
- The system fallback category is exactly `دسته‌بندی‌نشده` (`user_id IS NULL`) and must remain reachable.
- Income is **skippable**; **zero categories** is allowed at finish; only the **current** month is topped up (no back-fill).
- RTL, Persian digits, i18n strings via the existing `react-i18next` setup; reuse `formatMoney` and the amount-hide toggle on Home.
- TDD: failing test first, then code. Frequent commits. DRY, YAGNI.
- Per `CLAUDE.md`: update the `finance-backend` and `finance-frontend` skills as code changes (Task 10).

## Review Focus

- **Repeated onboarding finish (double-tap / retry):** second `POST /onboarding` must be a no-op returning the user — no duplicated categories, flag stays set. → Task 3.
- **Repeated income sync in the same month, including after the generated row was deleted:** must not create a second row; keyed off `income_month_key`, not row existence. → Task 4.
- **OTP-created user with no password:** has `onboarding_completed = False`, so must still be routed through the wizard. → Task 6.
- **Income set but no income-kind category picked:** salary catalog category is auto-added so the generated income has a home. → Task 3.
- **Income skipped (unset):** no sync row is created and no reference number renders on Home. → Task 4, Task 8.

---

### Task 1: User model fields, migration, and UserOut

**Files:**
- Modify: `backend/app/models.py` (User)
- Modify: `backend/app/schemas.py` (UserOut)
- Create: `backend/alembic/versions/0003_onboarding.py`
- Test: `backend/tests/test_me.py` (add cases)

**Interfaces:**
- Produces: `User.monthly_income: int | None`, `User.income_month_key: str | None`, `User.onboarding_completed: bool`; `UserOut` gains `monthly_income: int | None` and `onboarding_completed: bool`.

- [ ] **Step 1: Write the failing test** in `backend/tests/test_me.py`:

```python
def test_me_includes_onboarding_fields_defaults(client):
    token = _register_and_token(client, "onb@example.com")
    resp = client.get("/me", headers=_auth(token))
    assert resp.status_code == 200
    body = resp.json()
    assert body["onboarding_completed"] is False
    assert body["monthly_income"] is None
```

(Reuse / add the `_register_and_token` + `_auth` helpers already used in `test_categories.py`.)

- [ ] **Step 2: Run to verify it fails** — `cd backend && pytest tests/test_me.py -v` → FAIL (KeyError / missing field).

- [ ] **Step 3: Add the columns** to `User` in `models.py`: `monthly_income` (`BigInteger`, nullable), `income_month_key` (`String`, nullable), `onboarding_completed` (`Boolean`, `nullable=False`, `default=False`, `server_default="0"`). Add the three fields to `UserOut` (`monthly_income: int | None`, `onboarding_completed: bool`).

- [ ] **Step 4: Write migration** `0003_onboarding.py` with `revision="0003"`, `down_revision="0002"`, following `0002_otp.py` style: `op.add_column("users", ...)` for each of the three columns (`onboarding_completed` with `server_default="0"`); `downgrade` drops them.

- [ ] **Step 5: Run to verify it passes** — `pytest tests/test_me.py -v` → PASS. (Tests build schema via `Base.metadata.create_all`; the migration is for real Postgres.)

- [ ] **Step 6: Commit** — `feat(backend): add onboarding + income fields to User`.

---

### Task 2: Category catalog endpoint + scope GET /categories to the user

**Files:**
- Modify: `backend/app/categories.py`
- Test: `backend/tests/test_categories.py`

**Interfaces:**
- Produces: `GET /categories/catalog` → `list[CategoryOut]` (system categories, excluding the fallback). `GET /categories` → the caller's own categories **plus** the system fallback only.

- [ ] **Step 1: Rewrite/replace the failing test.** Replace `test_list_returns_seeded_defaults` with:

```python
def test_list_returns_only_fallback_for_new_user(client):
    token = _register_and_token(client, "scoped@example.com")
    resp = client.get("/categories", headers=_auth(token))
    assert resp.status_code == 200
    names = [c["name"] for c in resp.json()]
    assert names == ["دسته‌بندی‌نشده"]  # fallback only; no global defaults

def test_catalog_returns_defaults_without_fallback(client):
    token = _register_and_token(client, "catalog@example.com")
    resp = client.get("/categories/catalog", headers=_auth(token))
    assert resp.status_code == 200
    names = [c["name"] for c in resp.json()]
    assert "دسته‌بندی‌نشده" not in names
    for expected in ["خرید مواد غذایی", "حقوق و دستمزد"]:
        assert expected in names
```

Review any other assertion in this file that relied on defaults being listed by `GET /categories` and update it to the new contract.

- [ ] **Step 2: Run to verify it fails** — `pytest tests/test_categories.py -v` → FAIL.

- [ ] **Step 3: Implement.** In `list_categories`, return `own + [fallback]` where `fallback` is the system `دسته‌بندی‌نشده` row (reuse the `_get_uncategorized` helper). Add `GET /categories/catalog` returning system categories (`user_id IS NULL`) excluding the fallback name.

- [ ] **Step 4: Run to verify it passes** — `pytest tests/test_categories.py -v` → PASS.

- [ ] **Step 5: Commit** — `feat(backend): add category catalog endpoint and scope /categories to the user`.

---

### Task 3: POST /onboarding

**Files:**
- Modify: `backend/app/schemas.py` (add `OnboardingIn`)
- Modify: `backend/app/users.py` (add route)
- Test: `backend/tests/test_onboarding.py` (create)

**Interfaces:**
- Consumes: `CategoryCreate` (existing), `UserOut` (Task 1), `/categories/catalog` semantics (Task 2).
- Produces: `OnboardingIn { monthly_income: int | None = None, catalog_ids: list[int] = [], custom_categories: list[CategoryCreate] = [] }`; `POST /onboarding` → `UserOut`.

- [ ] **Step 1: Write failing tests** in `backend/tests/test_onboarding.py` (reuse `_register_and_token`/`_auth`; autouse seed fixture as in `test_categories.py`):

```python
def test_onboarding_copies_catalog_sets_income_and_flag(client):
    token = _register_and_token(client, "o1@example.com")
    catalog = client.get("/categories/catalog", headers=_auth(token)).json()
    pick = [c["id"] for c in catalog if c["name"] in ("خرید مواد غذایی", "حمل‌ونقل")]
    resp = client.post("/onboarding", headers=_auth(token), json={
        "monthly_income": 50000000, "catalog_ids": pick, "custom_categories": [],
    })
    assert resp.status_code in (200, 201)
    body = resp.json()
    assert body["onboarding_completed"] is True
    assert body["monthly_income"] == 50000000
    cats = client.get("/categories", headers=_auth(token)).json()
    names = {c["name"] for c in cats}
    assert {"خرید مواد غذایی", "حمل‌ونقل", "دسته‌بندی‌نشده"} <= names
    assert all(c["user_id"] is not None for c in cats if c["name"] != "دسته‌بندی‌نشده")

def test_onboarding_allows_zero_categories(client):
    token = _register_and_token(client, "o2@example.com")
    resp = client.post("/onboarding", headers=_auth(token), json={
        "monthly_income": None, "catalog_ids": [], "custom_categories": [],
    })
    assert resp.status_code in (200, 201)
    assert resp.json()["onboarding_completed"] is True

def test_onboarding_auto_adds_salary_when_income_set_without_income_category(client):
    token = _register_and_token(client, "o3@example.com")
    client.post("/onboarding", headers=_auth(token), json={
        "monthly_income": 1000, "catalog_ids": [], "custom_categories": [],
    })
    cats = client.get("/categories", headers=_auth(token)).json()
    assert any(c["kind"] == "income" for c in cats)

def test_onboarding_is_noop_when_already_completed(client):
    token = _register_and_token(client, "o4@example.com")
    catalog = client.get("/categories/catalog", headers=_auth(token)).json()
    first = [catalog[0]["id"]]
    client.post("/onboarding", headers=_auth(token), json={
        "monthly_income": 1000, "catalog_ids": first, "custom_categories": [],
    })
    client.post("/onboarding", headers=_auth(token), json={
        "monthly_income": 9999, "catalog_ids": first, "custom_categories": [],
    })
    cats = client.get("/categories", headers=_auth(token)).json()
    owned = [c for c in cats if c["user_id"] is not None]
    assert len(owned) == 1  # not duplicated
    assert client.get("/me", headers=_auth(token)).json()["monthly_income"] == 1000
```

- [ ] **Step 2: Run to verify it fails** — `pytest tests/test_onboarding.py -v` → FAIL (404 / no route).

- [ ] **Step 3: Implement `POST /onboarding`** in `users.py`, signature `onboard(body: OnboardingIn, db, current_user) -> User`. If `current_user.onboarding_completed`, return it unchanged. Otherwise: copy each valid catalog id (system, non-fallback) into a user-owned `Category`; create each `custom_categories` entry as user-owned; if `monthly_income` truthy and no created category has `kind == "income"`, copy the salary catalog category (`حقوق و دستمزد`); set `monthly_income`, set `onboarding_completed = True`; commit, refresh, return.

- [ ] **Step 4: Run to verify it passes** — `pytest tests/test_onboarding.py -v` → PASS.

- [ ] **Step 5: Commit** — `feat(backend): add POST /onboarding`.

---

### Task 4: POST /me/income/sync

**Files:**
- Modify: `backend/app/schemas.py` (add `IncomeSyncIn`)
- Modify: `backend/app/users.py` (add route)
- Test: `backend/tests/test_onboarding.py` (add cases)

**Interfaces:**
- Produces: `IncomeSyncIn { month_key: str, occurred_on: datetime.date }`; `POST /me/income/sync` → `UserOut`.

- [ ] **Step 1: Write failing tests** (append to `test_onboarding.py`):

```python
def test_income_sync_creates_one_row_then_noops(client):
    token = _register_and_token(client, "s1@example.com")
    client.post("/onboarding", headers=_auth(token), json={
        "monthly_income": 12345, "catalog_ids": [], "custom_categories": [],
    })
    payload = {"month_key": "1404-10", "occurred_on": "2025-12-22"}
    client.post("/me/income/sync", headers=_auth(token), json=payload)
    client.post("/me/income/sync", headers=_auth(token), json=payload)
    txns = client.get("/transactions", headers=_auth(token)).json()["items"]
    income = [t for t in txns if t["type"] == "income"]
    assert len(income) == 1 and income[0]["amount"] == 12345

def test_income_sync_noop_when_income_unset(client):
    token = _register_and_token(client, "s2@example.com")
    client.post("/onboarding", headers=_auth(token), json={
        "monthly_income": None, "catalog_ids": [], "custom_categories": [],
    })
    client.post("/me/income/sync", headers=_auth(token),
                json={"month_key": "1404-10", "occurred_on": "2025-12-22"})
    txns = client.get("/transactions", headers=_auth(token)).json()["items"]
    assert txns == []

def test_income_sync_does_not_resurrect_deleted_row(client):
    token = _register_and_token(client, "s3@example.com")
    client.post("/onboarding", headers=_auth(token), json={
        "monthly_income": 500, "catalog_ids": [], "custom_categories": [],
    })
    payload = {"month_key": "1404-10", "occurred_on": "2025-12-22"}
    client.post("/me/income/sync", headers=_auth(token), json=payload)
    tid = client.get("/transactions", headers=_auth(token)).json()["items"][0]["id"]
    client.delete(f"/transactions/{tid}", headers=_auth(token))
    client.post("/me/income/sync", headers=_auth(token), json=payload)
    assert client.get("/transactions", headers=_auth(token)).json()["items"] == []
```

(Confirm the transactions list/delete routes used here match `backend/app/transactions.py`; adjust paths if they differ.)

- [ ] **Step 2: Run to verify it fails** — `pytest tests/test_onboarding.py -v` → FAIL.

- [ ] **Step 3: Implement `POST /me/income/sync`**, signature `income_sync(body: IncomeSyncIn, db, current_user) -> User`. If `current_user.monthly_income` and `current_user.income_month_key != body.month_key`: create a `Transaction(user_id=current_user.id, type="income", amount=monthly_income, occurred_on=body.occurred_on, category_id=<first user income category id or None>)`; set `income_month_key = body.month_key`; commit. Return the user.

- [ ] **Step 4: Run to verify it passes** — `pytest tests/test_onboarding.py -v` → PASS.

- [ ] **Step 5: Commit** — `feat(backend): add idempotent monthly income sync`.

---

### Task 5: Frontend API types + client functions

**Files:**
- Modify: `frontend/src/api/types.ts`
- Modify: `frontend/src/api/categories.ts`
- Create: `frontend/src/api/onboarding.ts`

**Interfaces:**
- Produces: `UserOut` gains `monthly_income: number | null`, `onboarding_completed: boolean`. New types `OnboardingBody { monthly_income: number | null; catalog_ids: number[]; custom_categories: CreateCategoryBody[] }`, `IncomeSyncBody { month_key: string; occurred_on: string }`. New functions `listCategoryCatalog(): Promise<CategoryOut[]>`, `postOnboarding(body: OnboardingBody): Promise<UserOut>`, `syncIncome(body: IncomeSyncBody): Promise<UserOut>`.

- [ ] **Step 1:** Add the two fields to `UserOut` and the two new body interfaces in `types.ts`.
- [ ] **Step 2:** Add `listCategoryCatalog` to `categories.ts` (`GET /categories/catalog`). Create `api/onboarding.ts` with `postOnboarding` (`POST /onboarding`) and `syncIncome` (`POST /me/income/sync`), mirroring the existing `apiClient` call style in `api/auth.ts`.
- [ ] **Step 3: Verify it compiles** — `cd frontend && npx tsc --noEmit` → no errors.
- [ ] **Step 4: Commit** — `feat(frontend): api types and client for onboarding + income sync`.

(No standalone test task — these are thin client wrappers exercised by Tasks 6–8.)

---

### Task 6: Routing gate for onboarding

**Files:**
- Create: `frontend/src/app/RequireOnboarded.tsx`
- Modify: `frontend/src/app/Router.tsx`
- Create: `frontend/src/pages/Onboarding.tsx` (shell only here; wizard in Task 7)
- Test: `frontend/src/app/RequireOnboarded.test.tsx`

**Interfaces:**
- Consumes: `useAuth().user.onboarding_completed` (Task 5).
- Produces: `RequireOnboarded` wrapper component; `/onboarding` route under `RequireAuth`.

- [ ] **Step 1: Write failing test** `RequireOnboarded.test.tsx`, mirroring `RequireAuth.test.tsx`: an authenticated user with `onboarding_completed: false` renders a redirect to `/onboarding`; with `true`, renders the `<Outlet/>` child. Mock `useAuth` the way `RequireAuth.test.tsx` does.
- [ ] **Step 2: Run to verify it fails** — `cd frontend && npx vitest run src/app/RequireOnboarded.test.tsx` → FAIL.
- [ ] **Step 3: Implement** `RequireOnboarded` (reads `useAuth`; while `loading`, render nothing/spinner like `RequireAuth`; if `user && !user.onboarding_completed` → `<Navigate to="/onboarding" replace/>`; else `<Outlet/>`). In `Router.tsx`, wrap the `AppShell` route group with `<RequireOnboarded>` inside the existing `RequireAuth` element, and add `<Route path="/onboarding" element={<Onboarding/>} />` inside the `RequireAuth` group but outside `AppShell`. `Onboarding.tsx` for now: if `user?.onboarding_completed` → `<Navigate to="/" replace/>`, else render a placeholder (wired in Task 7).
- [ ] **Step 4: Run to verify it passes** — `npx vitest run src/app/RequireOnboarded.test.tsx` → PASS.
- [ ] **Step 5: Commit** — `feat(frontend): gate app behind onboarding-completed flag`.

---

### Task 7: Onboarding wizard (two steps)

**Files:**
- Create: `frontend/src/features/onboarding/OnboardingWizard.tsx`
- Modify: `frontend/src/pages/Onboarding.tsx` (render the wizard)
- Modify: `frontend/src/i18n/*` (add `onboarding.*` keys — match the existing i18n file layout)
- Test: `frontend/src/features/onboarding/OnboardingWizard.test.tsx`

**Interfaces:**
- Consumes: `listCategoryCatalog`, `postOnboarding` (Task 5); `useAuth().refreshUser`; the color/image preset constants and form UI pattern from `ManageCategories.tsx`.
- Produces: a wizard that collects income (skippable) then category selection (zero allowed) and finishes.

- [ ] **Step 1: Write failing test** `OnboardingWizard.test.tsx` (Testing-Library, mock `api/onboarding` and `api/categories`, mock `useAuth`): render; on step 1 click "skip"/next with no income; on step 2 the catalog renders and some are preselected; toggle one off; click finish; assert `postOnboarding` was called once with `monthly_income: null` and `catalog_ids` reflecting the selection; assert `refreshUser` called. Follow the mocking style in `pages/Login.test.tsx`.
- [ ] **Step 2: Run to verify it fails** — `npx vitest run src/features/onboarding/OnboardingWizard.test.tsx` → FAIL.
- [ ] **Step 3: Implement the wizard.** Step 1: an amount input (Persian-digit handling consistent with `AddTransactionSheet`; store minor units) with a Skip and a Next. Step 2: fetch `listCategoryCatalog`, show the catalog as a toggle grid with all preselected, an "add custom" form reusing `ManageCategories`' color/image presets and kind toggle (custom entries held in local state as `CreateCategoryBody[]`, not yet POSTed). Finish: build `OnboardingBody` (income `null` if skipped; `catalog_ids` from selected catalog rows; `custom_categories` from the local customs), `await postOnboarding(...)`, `await refreshUser()`, `navigate("/")`. Add `onboarding.*` i18n strings (step titles, income label/placeholder, skip/next/back/finish, add-custom copy) in Persian. Render `<OnboardingWizard/>` from `Onboarding.tsx` (keeping the already-onboarded redirect from Task 6).
- [ ] **Step 4: Run to verify it passes** — `npx vitest run src/features/onboarding/OnboardingWizard.test.tsx` → PASS.
- [ ] **Step 5: Commit** — `feat(frontend): onboarding wizard for income and categories`.

---

### Task 8: Income sync on load + Home reference number

**Files:**
- Modify: `frontend/src/pages/Home.tsx`
- Modify: `frontend/src/i18n/*` (add `home.monthly_income` label)
- Test: `frontend/src/pages/Home.test.tsx` (create, or extend existing Home test if present)

**Interfaces:**
- Consumes: `syncIncome` (Task 5); `useAuth().user.monthly_income`; `jalaliMonthKey` and the first-day computation already in `Home.tsx` (`currentJalaliMonthRange().from`); `formatMoney`; the existing `hidden` amount toggle.

- [ ] **Step 1: Write failing tests** `Home.test.tsx` (mock `api/onboarding`, `features/summary/useSummary`, `api/transactions`, `useAuth`): (a) when `user.monthly_income` is set, a reference element (`data-testid="monthly-income"`) renders the formatted amount, and `syncIncome` is called once on mount with `month_key` = `jalaliMonthKey(today)` and `occurred_on` = current Jalali month's first day; (b) when `monthly_income` is `null`, no `monthly-income` element renders and `syncIncome` is not called; (c) toggling hide blanks the reference like other amounts.
- [ ] **Step 2: Run to verify it fails** — `npx vitest run src/pages/Home.test.tsx` → FAIL.
- [ ] **Step 3: Implement.** In `Home`, add a mount effect: if `user?.monthly_income != null`, call `syncIncome({ month_key: jalaliMonthKey(todayIso), occurred_on: range.from })`, then `reloadSummary()` + `reloadRecent()`. Render a labelled reference (`data-testid="monthly-income"`) under the header when `monthly_income != null`, formatted with `money(...)` so the hide toggle applies. Add the `home.monthly_income` i18n label.
- [ ] **Step 4: Run to verify it passes** — `npx vitest run src/pages/Home.test.tsx` → PASS.
- [ ] **Step 5: Commit** — `feat(frontend): sync monthly income on load and show it on Home`.

---

### Task 9: Full-suite verification

**Files:** none (verification only)

- [ ] **Step 1:** `cd backend && pytest -q` → all pass.
- [ ] **Step 2:** `cd frontend && npx tsc --noEmit && npx vitest run` → all pass.
- [ ] **Step 3:** If any pre-existing test asserted the old `GET /categories` global-defaults behavior (e.g. in transaction/summary/category-picker tests), update it to the new contract and re-run. Commit any such fixes — `test: update category expectations for user-scoped categories`.

---

### Task 10: Update skills

**Files:**
- Modify: `.claude/skills/finance-backend/SKILL.md`
- Modify: `.claude/skills/finance-frontend/SKILL.md`

- [ ] **Step 1:** In `finance-backend`, document: the three new `User` fields; `/categories` now returns own + fallback only; `/categories/catalog`; `POST /onboarding`; `POST /me/income/sync` (idempotent, keyed by `income_month_key`); note backend stays Gregorian.
- [ ] **Step 2:** In `finance-frontend`, document: the `/onboarding` route + `RequireOnboarded` gate; the wizard location; income sync on Home mount with frontend-computed Jalali `month_key`/first-day; the Home reference number.
- [ ] **Step 3: Commit** — `docs: update finance skills for onboarding + income`.
```
