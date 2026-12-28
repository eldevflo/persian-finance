# Persian Personal Finance App

A publishable Persian (RTL, Jalali-calendar) personal finance web app.
- **Spec:** `docs/superpowers/specs/2026-12-25-persian-finance-app-design.md`
- **Plan:** `docs/superpowers/plans/2026-12-25-persian-finance-app.md`
- **Stack:** React + Vite + TypeScript (frontend), FastAPI + SQLAlchemy + Postgres (backend).

## Rules

- **Create related skills for agents as you build.** As each part of the
  app is implemented, create a corresponding skill (under `.claude/skills/`)
  that captures how to work on that area — its conventions, key files,
  gotchas, and how to run/test it — so future agents working on that part
  start with the right context. Keep these skills updated as the code
  changes.
- avoid long components. if a component is more than 100 lines break it into smaller components
- consider performance in each task 
- prioritize clean code
- choose simple solutions rather than too much complicated solutions
