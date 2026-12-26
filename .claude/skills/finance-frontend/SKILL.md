---
name: finance-frontend
description: Use when working on the Persian finance app's React frontend under frontend/ — building or changing screens, components, the design system/theming, i18n, charts, the API client, auth flows, routing, motion, or sound. Covers the layout, conventions (RTL, Jalali, Persian digits, money in minor units), how to run and test it, and the gotchas.
---

# Persian Finance App — Frontend

React + Vite + TypeScript SPA under `frontend/`. Persian (Farsi), RTL,
Jalali-calendar, warm Apple-like aesthetic, light/dark. Consumes the FastAPI
backend (see the `finance-backend` skill).
Spec: `docs/superpowers/specs/2026-12-25-persian-finance-app-design.md`.

## Running & testing

- Deps in `frontend/node_modules`. Work from `frontend/`:
  - Dev: `npm run dev` (Vite, default origin http://localhost:5173).
  - Tests: `npx vitest run` (Vitest 3 + React Testing Library, jsdom). **Run it
    from `frontend/`** — running from the repo root picks up a different Vitest
    with a Node (non-jsdom) env and every render fails with `document is not
    defined`.
  - Typecheck: `npx tsc --noEmit`. Build: `npm run build`.
- Backend expected at `http://localhost:8000` (override with `VITE_API_URL`).
  The backend enables CORS for `localhost:5173` / `127.0.0.1:5173`.
- Tooling: Vite 6 + Vitest 3 are aligned (a single Vite in the tree). Don't
  reintroduce a mismatched vitest/vite major (it causes a duplicate Vite and a
  `vitest.config.ts` type error).

## Layout (`frontend/src/`)

- `api/` — `client.ts` (`apiClient<T>`: Bearer attach, `ApiError`, one-shot 401
  refresh+retry, `VITE_API_URL` base), `types.ts` (mirror the backend; **all
  entity ids/`category_id`/`user_id` are `number`**), and `auth.ts`/`categories.ts`/
  `transactions.ts`/`summary.ts` typed endpoint fns. `auth/tokenStore.ts` holds
  access+refresh in localStorage.
- `auth/` — `AuthProvider.tsx` + `useAuth.ts`: `{user, loading, isAuthenticated,
  login, register, requestOtp, verifyOtp, logout, setUser, refreshUser}`. Stores
  tokens then `getMe`; restores session on mount.
- `theme/` — `tokens.css` (CSS vars light `:root` / dark `[data-theme="dark"]`),
  `ThemeProvider.tsx`, `useTheme()` → `{theme,setTheme,resolved}` (light|dark|
  system; localStorage `finance-theme`).
- `lib/` — `currency.ts` (`CurrencyCode`, `CURRENCIES`, `formatMoney`, `toMinor`,
  `fromMinor`), `dates.ts` via `jalaali-js`: display/format (`toJalali`,
  `jalaliMonthKey`, `formatJalaliMonth`, `formatJalaliLong`, `toPersianDigits`),
  conversion (`toJalaliParts`, `jalaliToISO`, `jalaliMonthLength`,
  `jalaliWeekdayIndex`, `todayISO`), and name arrays (`JALALI_MONTH_NAMES`,
  `JALALI_WEEKDAYS_SHORT/LONG`, Saturday-first). All conversion is pure integer
  y/m/d math — only `jalaliWeekdayIndex` touches a `Date`, built from local
  components to read a weekday (never parse an ISO string as a UTC instant).
- `components/` — shared, feature-agnostic UI. `Calendar.tsx` (Jalali month grid,
  Saturday-first, dimmed Fridays, today ring, RTL nav; ISO in/out) and
  `DatePicker.tsx` (default export: field + framer-motion popover holding
  `Calendar`, closes on Escape/outside-click). Both speak ISO `"YYYY-MM-DD"`
  strings (or `null`), not JS `Date`. `DatePicker` props: `value`, `onChange`,
  `placeholder`, `clearable`, `weekday`, `min`, `max`, `disabled`, `data-testid`.
- `app/` — `Router.tsx` (public `/login`,`/register`,`/otp`; protected `/`,
  `/transactions`,`/insights`,`/settings`), `RequireAuth.tsx`, `AppShell.tsx`
  (RTL layout, nav, "+" trigger wired to the add sheet), `BottomNav.tsx`.
- `features/` — `transactions/` (`AddTransactionSheet.tsx` create+edit via optional
  `transaction` prop, `CategoryPicker.tsx`, `TransactionList.tsx`+`groupByJalaliDate`,
  `TransactionFilters.tsx`), `categories/` (`useCategories.ts`, `ManageCategories.tsx`),
  `summary/` (`useSummary.ts`, `SummaryCards.tsx`, `SpendingDonut.tsx`, `TrendBars.tsx`
  + `bucketByJalaliMonth.ts`), `insights/` (`RangePicker.tsx`, `computeCategoryShares.ts`,
  `CategoryBreakdown.tsx`).
- `motion/` — `presets.ts` (Framer Motion springs + reduced-motion variants),
  `MotionConfig.tsx`. `sound/` — `SoundProvider.tsx`, `useSound.ts` (`play(name)`
  reads the pref at play time, silent when off), `useSoundPref.ts` (localStorage
  `finance-sound`, default OFF).
- `pages/` — `Login`, `Register`, `OtpLogin`, `Home`, `Transactions`, `Insights`,
  `Settings`. `locales/fa.json` — all Persian strings (add new keys here).

## Conventions

- **RTL + Persian everywhere.** `<html dir="rtl" lang="fa">`. All copy via
  react-i18next `fa` bundle (`t("...")`) — never hardcode user-facing strings.
- **Money in minor units.** Amounts from the API are integer minor units; format
  with `formatMoney(minor, user.currency)`; parse user input with
  `toMinor(input, currency)` (handles Persian digits). Never show raw Latin-digit
  numbers — use the formatters / `toPersianDigits`.
- **Dates: store Gregorian, show Jalali.** Send `occurred_on` as Gregorian ISO to
  the API; display with `toJalali`/`formatJalaliLong`; bucket/group with
  `jalaliMonthKey`. **Never use a native `<input type="date">`** (it renders a
  Gregorian picker) — use `components/DatePicker` for all date entry; for a range,
  compose two (`from`/`to`, wiring `min`/`max` to each other).
- **Design tokens, not raw colors.** Use `bg-background`, `bg-card`,
  `text-foreground`, `text-muted`, `text-positive` (income/green),
  `text-negative` (expense/coral), `bg-accent`, `shadow-md`, `rounded-3xl`. They
  adapt to light/dark automatically.
- **Overlays portal to `document.body`.** Popovers, sheets, and modals must
  `createPortal(..., document.body)` — rendered inline they get trapped in an
  ancestor stacking context (e.g. a page's `<main class="relative z-10">` or a
  framer-motion `motion.div`) and paint under the fixed bottom nav / get clipped.
  `DatePicker` and `AddTransactionSheet` both portal for this reason.
- **Category icons/colors come from `image_key`/`color_key`.** The source of
  truth for the keys is the backend seed (`backend/app/seed.py`, e.g.
  `fork_and_knife`, `house_key`). Resolve icons via `lib/categoryIcons`
  (`categoryEmoji`) — don't hardcode a second map; add new keys there so both the
  seed and user-created categories render.
- **Motion & sound** honor user settings: use `motion/presets` (collapse to
  reduced variants under `prefers-reduced-motion`) and `useSound().play(...)`
  (silent unless the user enabled sound).
- **Pure helpers are unit-tested** (`bucketByJalaliMonth`, `computeCategoryShares`,
  `groupByJalaliDate`, currency/date utils). Extract logic into pure functions
  and test those directly; follow TDD (RED→GREEN).

## Known deferred items (see plan ledger "Deferred minors")

Sound cues use stub silent data-URIs — add real short audio to `/public` before
shipping. Recent-tx rows on Home show a category placeholder (join with
`useCategories` for names). API client has no single-flight refresh. FOUC: theme
is applied post-mount (could pre-set `data-theme` via an inline head script).
