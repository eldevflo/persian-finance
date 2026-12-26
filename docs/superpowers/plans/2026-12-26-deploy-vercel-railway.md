# Deploy to Vercel + Railway Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the Persian finance app live — Vite frontend on Vercel, FastAPI + Postgres on Railway.

**Architecture:** Frontend builds to static assets served by Vercel and reads its backend URL from `VITE_API_URL`. Backend runs as a persistent uvicorn process on Railway with a managed Postgres plugin (DATABASE_URL auto-injected); migrations run on startup as they do today.

**Tech Stack:** Vite/React (frontend), FastAPI/SQLAlchemy/Alembic (backend), psycopg2, Railway, Vercel.

**Spec:** `docs/superpowers/specs/2026-12-26-deploy-vercel-railway-design.md`

## Global Constraints

- Secrets (`JWT_SECRET`, `DATABASE_URL`) never committed — set via CLI/dashboard only.
- SQLite stays the default for local dev and tests; Postgres is production-only via env.
- `CORS_ORIGINS` in production is the exact Vercel origin, never `*` or localhost.
- Deploy driver: CLI, user runs interactive logins.

## Review Focus

- `postgres://` scheme from Railway → SQLAlchemy must still connect (normalized to `postgresql://`). Covered in Task 1.
- Unknown client-side route on a hard refresh → Vercel serves the SPA, not a 404. Covered in Task 2.
- Missing `VITE_API_URL` at build → frontend silently falls back to localhost (dev-only, acceptable; verified in Task 4).

---

### Task 1: Postgres driver + DB URL normalization

**Files:**
- Modify: `backend/pyproject.toml` (add `psycopg2-binary` to dependencies)
- Modify: `backend/app/config.py` (normalize `postgres://` → `postgresql://`)
- Test: `backend/tests/test_config.py`

**Interfaces:**
- Produces: `Settings.database_url` is always a scheme SQLAlchemy accepts (`postgresql://` or `sqlite://`).

- [ ] **Step 1: Write the failing test**

```python
def test_postgres_scheme_is_normalized():
    s = Settings(database_url="postgres://u:p@host:5432/db")
    assert s.database_url == "postgresql://u:p@host:5432/db"

def test_sqlite_url_unchanged():
    s = Settings(database_url="sqlite:///./finances.db")
    assert s.database_url == "sqlite:///./finances.db"
```

- [ ] **Step 2: Run to verify it fails**

Run: `cd backend && python -m pytest tests/test_config.py -v`
Expected: FAIL (postgres:// not normalized).

- [ ] **Step 3: Implement**

Add a pydantic `field_validator` (mode="after" or a `@field_validator("database_url")`) on `Settings` that replaces a leading `postgres://` with `postgresql://`, leaving other schemes untouched. Add `"psycopg2-binary>=2.9"` to `[project].dependencies` in `pyproject.toml`.

- [ ] **Step 4: Run to verify it passes**

Run: `cd backend && python -m pytest tests/test_config.py -v`
Expected: PASS. Also run full suite: `python -m pytest` → all green.

- [ ] **Step 5: Commit**

```bash
git add backend/pyproject.toml backend/app/config.py backend/tests/test_config.py
git commit -m "feat(backend): add postgres driver and normalize DATABASE_URL scheme"
```

---

### Task 2: Railway Procfile + Vercel SPA config

**Files:**
- Create: `backend/Procfile`
- Create: `frontend/vercel.json`

- [ ] **Step 1: Create `backend/Procfile`**

```
web: uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

- [ ] **Step 2: Create `frontend/vercel.json`** (SPA rewrite so deep links don't 404)

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

- [ ] **Step 3: Verify frontend still builds locally**

Run: `cd frontend && npm run build`
Expected: build succeeds, `dist/` produced.

- [ ] **Step 4: Commit**

```bash
git add backend/Procfile frontend/vercel.json
git commit -m "chore: add Railway Procfile and Vercel SPA rewrite"
```

---

### Task 3: Deploy backend to Railway + Postgres

**Prereqs:** Railway CLI installed; user logged in (`! railway login`).

- [ ] **Step 1:** Ensure Railway CLI present (`railway --version`); if missing, install (`npm i -g @railway/cli` or brew).
- [ ] **Step 2:** From `backend/`, init a Railway project and add the Postgres plugin (service root = `backend/`). DATABASE_URL is auto-wired into the service.
- [ ] **Step 3:** Set `JWT_SECRET` to a strong random value via `railway variables`.
- [ ] **Step 4:** Deploy (`railway up`). Watch build logs for a clean uvicorn start and successful `alembic upgrade head`.
- [ ] **Step 5: Verify** — `curl https://<backend>.up.railway.app/health` returns `{"status":"ok"}`. Record the backend URL.

---

### Task 4: Deploy frontend to Vercel

**Prereqs:** Vercel CLI installed; user logged in (`! vercel login`).

- [ ] **Step 1:** Ensure Vercel CLI present (`vercel --version`); if missing, `npm i -g vercel`.
- [ ] **Step 2:** From `frontend/`, set `VITE_API_URL` = backend URL from Task 3 (Vercel env for Production).
- [ ] **Step 3:** Deploy (`vercel --prod`), root dir `frontend/`, build `npm run build`, output `dist`.
- [ ] **Step 4: Verify** — open the Vercel URL; app loads, static assets 200. Record the frontend origin.

---

### Task 5: Wire CORS end-to-end

- [ ] **Step 1:** Set `CORS_ORIGINS` on Railway to the Vercel origin as a JSON array, e.g. `["https://<app>.vercel.app"]`.
- [ ] **Step 2:** Redeploy backend (`railway up` or trigger redeploy) so the new CORS value takes effect.
- [ ] **Step 3: Verify end-to-end** — from the live frontend, sign up / log in; confirm the auth request succeeds with no CORS error in the browser console.
- [ ] **Step 4:** Update the `finance-backend` / `finance-frontend` skills (and CLAUDE.md if useful) with the deploy URLs and the deploy command recap.
