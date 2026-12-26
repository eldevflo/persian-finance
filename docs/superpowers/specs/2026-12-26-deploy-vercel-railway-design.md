# Deploy: Frontend on Vercel, Backend + Postgres on Railway

**Date:** 2026-12-26
**Size:** Small change (mostly config + orchestration)

## Intent / why
Get the Persian finance app live on the internet. The user asked to deploy to
Vercel; Vercel is the right home for the static Vite frontend but not for a
persistent FastAPI process or a database, so the backend + Postgres go to
Railway.

## Goals
- Frontend served from Vercel, built from `frontend/`.
- FastAPI backend running as a persistent service on Railway with managed Postgres.
- Frontend talks to the backend over HTTPS; auth/CORS work end to end.
- Reproducible: config committed so future deploys are `git push` / CLI re-run.

## Non-goals
- Custom domain (use the default `*.vercel.app` / `*.up.railway.app` for now).
- CI/CD pipelines, staging environments, migrations-as-a-separate-job.
- Rewriting the backend for serverless.

## Anti-goals
- Don't commit real secrets (JWT secret, DB URL) to the repo.
- Don't leave CORS as `*` or pointing at localhost in production.

## Approaches considered
1. **Frontend Vercel + backend Railway/Postgres (CHOSEN).** Backend runs as a
   normal long-lived process, so `run_migrations_on_startup` and SQLAlchemy work
   unchanged. One small driver addition. Cleanest fit.
2. **Everything on Vercel + Neon Postgres.** Rejected: requires rewrapping FastAPI
   as serverless functions, dropping migrate-on-startup, cold starts.
3. **Frontend only on Vercel.** Rejected: leaves the app non-functional (no API).

## The how (decided)
- **Backend host:** Railway, FastAPI service (root dir `backend/`) + Postgres plugin.
- **Deploy driver:** CLI, user runs interactive logins (`vercel login`, `railway login`).

### Code / config changes
1. **Postgres driver** — add `psycopg2-binary` to `backend/pyproject.toml` deps
   (SQLite stays the default for local/tests).
2. **DB URL normalization** — in `app/config.py`, rewrite a `postgres://` URL to
   `postgresql://` (Railway sometimes emits the old scheme; SQLAlchemy rejects it).
3. **Railway start command** — add `backend/Procfile`:
   `web: uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
4. **Vercel SPA + build config** — add `frontend/vercel.json` with a catch-all
   rewrite to `/index.html` so client-side routes don't 404.

### Environment variables (set in dashboards/CLI, never committed)
- Railway backend: `JWT_SECRET` (strong random), `CORS_ORIGINS` as a JSON array
  (e.g. `["https://<app>.vercel.app"]`), `DATABASE_URL` (auto-wired by Railway).
- Vercel frontend: `VITE_API_URL` = the Railway backend HTTPS URL.

### Deploy order (resolves the URL chicken-and-egg)
1. Deploy backend to Railway, add Postgres, set `JWT_SECRET` → get backend URL.
2. Verify `GET /health` on the backend URL.
3. Deploy frontend to Vercel with `VITE_API_URL` = backend URL → get frontend URL.
4. Set `CORS_ORIGINS` on Railway to the Vercel URL, redeploy backend.
5. End-to-end check: sign up / log in from the live frontend.

## Left to the builder
- Exact Railway/Vercel project names.
- Whether to also set a root-path redirect or leave the default Vercel 404 for
  unknown non-SPA paths (default is fine).
