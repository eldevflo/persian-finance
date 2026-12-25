# Persian Personal Finance App — Design

_Date: 2026-12-25_

## Intent & why

A web app that acts as a friendly "personal accountant." A person opens
it, sees a clear summary of where they stand this month, and can log a
new expense or income in seconds. Over time it shows them where their
money goes, so they feel in control.

It is in **Persian** with a warm, iconic, Apple-like feel (soft rounded
cards, pastel accent colors, playful icons, smooth spring motion and
subtle UI sounds), in both light and dark mode. It is **publishable for
everyone**: anyone can sign up and keep their own private data.

The visual language comes from the reference image the user provided — we
take its *look, feel, and colors*, not its features (no gamification, AI
forecasting, or world maps).

## Goals

- **Fast logging:** add an income or expense from the home screen in a
  few taps.
- **Summary dashboard:** current balance/position and income-vs-expense
  for the selected period, front and center.
- **See where money goes:** spending broken down by category, and trends
  over time — the "accountant" insight.
- **Categories:** ship a set of **predefined categories, each with a
  related funny/playful image** (matching the reference's warm, iconic
  feel). Users can also **define their own custom categories**.
- **Transaction history:** a list filterable by category and date range.
- **Accounts:** sign-up / login; each user's data is private to them.
- **Currency choice:** user picks from **Rial (default), Toman, CAD,
  USD**. Display-only.
- **Persian-native:** RTL layout, Jalali (Shamsi) calendar everywhere,
  Persian digits (۱۲۳).
- **Light & dark mode.**
- **Apple-like polish:** spring animations, subtle sounds, iconic UI,
  honoring `prefers-reduced-motion`.

## Non-goals (v1)

- Bank account / SMS / statement import — manual entry only.
- Live currency **conversion** between currencies (each user's data lives
  in their one chosen currency).
- Gamified savings (levels, badges, missions), AI forecasting, country /
  map comparisons.
- Budgets and savings goals (candidate for a later version, not v1).
- Shared / multi-person accounts.
- Native mobile apps (responsive web only).

### Planned for a later version (captured now, not v1)

- **Friends & shared expenses:** add friends, keep a friends list, and
  track shared activity — e.g. splitting the cost of a trip. How
  splitting, settling up, invites, and privacy work is to be brainstormed
  and decided later. Noted here so the data model can leave room for it.

## Anti-goals (what makes it a failure even if it "works")

- Feels cluttered, corporate, or generic instead of warm and iconic.
- Logging a transaction feels slow or buried.
- RTL, Jalali dates, or Persian number formatting look broken or
  half-applied.
- Motion/sound that annoys or ignores accessibility settings.

## Constraints

- Full RTL layout; the reference image is LTR and must be mirrored.
- Jalali calendar for all dates, inputs, grouping, and chart axes.
- Persian digit rendering and locale-correct currency formatting
  (Rial/Toman show no decimals; CAD/USD show two).
- Accessibility: reduced-motion support, sufficient contrast in both
  themes, keyboard-usable forms.

## Approaches considered

- **A — Next.js + TypeScript + Supabase.** One language end to end,
  hosted auth, fastest to publish. Rejected by user (leans on a hosted
  backend service).
- **B — React (Vite) frontend + Python/FastAPI backend. ← chosen.** Full
  ownership of the backend in Python; clean separation of concerns. Costs
  two languages and building auth ourselves, but the user wants to own
  the backend.
- **C — SvelteKit.** Lighter and smooth, but a smaller ecosystem for
  Persian/RTL and chart components means more built from scratch.
  Rejected.

## The how (decided)

### Stack

- **Frontend:** React + Vite + TypeScript; Tailwind CSS (theming, dark
  mode, RTL); Framer Motion (animation); Recharts (charts);
  react-i18next (Persian strings); Howler.js (UI sounds); a Jalali date
  library (e.g. `dayjs` + jalali plugin or `jalaali-js`) for Shamsi
  dates and Persian digits.
- **Backend:** Python + FastAPI; SQLAlchemy ORM; Pydantic schemas;
  Alembic migrations; JWT auth (access + refresh) with password hashing
  (passlib/bcrypt).
- **Database:** PostgreSQL in production; SQLite for local dev.

### Repository shape

A monorepo with `frontend/` and `backend/` directories, each
independently runnable, plus this `docs/` tree.

### Data model (initial)

- **User:** id, email (optional), phone (optional), password hash,
  display name, `currency` (default `IRR`/Rial), `theme` preference,
  created_at. At least one of email/phone is required and unique.
- **Category:** id, user_id (nullable → system defaults vs. user-made),
  name, image/icon key, color key, kind (expense | income). Predefined
  categories ship with a related funny/playful image; user-made ones pick
  from the same image/icon set (and a color).
- **Transaction:** id, user_id, type (income | expense), amount (stored
  as integer in the currency's minor unit to avoid float errors),
  category_id, occurred_on (date, stored as Gregorian, displayed Jalali),
  note (optional), created_at.

A user has one implicit money "position"; no separate multi-account
ledger in v1.

### Key API surface

- **Auth** supports three paths: **email + password**, **phone +
  password**, and **phone + OTP** (SMS code). Endpoints:
  `POST /auth/register`, `POST /auth/login` (email-or-phone + password),
  `POST /auth/otp/request` (send SMS code), `POST /auth/otp/verify`
  (code → tokens), `POST /auth/refresh`, `GET /me`, `PATCH /me`
  (currency, theme, name). OTP delivery uses an SMS provider
  (e.g. Kavenegar); provider choice and keys are a deployment detail.
- `GET/POST/PATCH/DELETE /transactions` (list supports date-range and
  category filters, pagination).
- `GET/POST/PATCH/DELETE /categories`.
- `GET /summary?from=&to=` → totals (income, expense, net) and
  per-category breakdown for the period, feeding the dashboard and charts.

### Screens

1. **Auth** — sign up / log in.
2. **Home / Dashboard** — balance/net for the period; income vs. expense;
   a prominent "+" to add a transaction; recent transactions. Charts:
   spending-by-category **donut**, income-vs-expense **bar/line** across
   months.
3. **Add transaction** — sheet/modal: amount (big numeric entry),
   income/expense toggle, category picker (icon grid), Jalali date,
   optional note. Designed so the common case is a few taps.
4. **Transactions** — filterable, searchable list grouped by Jalali date.
5. **Insights** — deeper breakdowns and trends over a chosen range.
6. **Settings** — currency, theme (light/dark/system), language, manage
   categories, account.

### Design system

- Tokens (color, radius, spacing, shadow, motion) derived from the
  reference image: soft off-white/neutral surfaces, pastel accent pops
  (green, lilac, coral, blue), large rounded cards, gentle shadows.
- Light and dark palettes from the same token set.
- Motion: Framer Motion spring presets for card entrance, sheet
  presentation, number count-ups, and tab transitions; all gated by
  `prefers-reduced-motion`.
- Sound: short, subtle cues (add, success, toggle) via Howler, off by
  default or easily muted.
- Iconography: a friendly, consistent icon set for categories and nav.

## Left to the builder

- Exact default category list, icon choices, and color assignments.
- Precise color/token values extracted from the reference image and the
  dark-mode counterparts.
- Choice of specific Jalali date library and icon library.
- Folder structure within `frontend/` and `backend/`.
- Chart micro-decisions (legend placement, empty states).
- Deployment targets (e.g. static host for frontend, a Python host +
  managed Postgres for backend) — to be chosen when we get there.
