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
  entity ids/`category_id`/`user_id` are `number`**; `UserOut` now carries
  `monthly_income: number | null` and `onboarding_completed: boolean`), and
  `auth.ts`/`categories.ts`/`transactions.ts`/`summary.ts` typed endpoint fns.
  `categories.ts` also exports `listCategoryCatalog` (calls `GET /categories/catalog`).
  `onboarding.ts` exports `postOnboarding` and `syncIncome`.
  `recurringExpenses.ts` — `list`/`listDue`/`create`/`update`/`delete`/`confirm`/
  `skip` for recurring templates (see Recurring expenses below).
  `auth/tokenStore.ts` holds access+refresh in localStorage.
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
  `amountInput.ts` — `groupAmount(input, minorUnits)` (pure: Persian-digit
  thousands grouping with `٬`/`٫`, decimal clamped to `minorUnits`, 0-decimal
  drops the fraction; unit-tested) and the `useAmountInput(minorUnits)` hook
  behind the amount-entry fields.
- `components/` — shared, feature-agnostic UI. `Input.tsx` (adapted from
  vibefarsi: `Input` + `Label` + `Field` wrapper; props `startAddon`/`endAddon`/
  `error` plus native input attrs; styled with app tokens — `rounded-xl border
  border-border bg-background/60 focus:ring-accent`, no `cn`/shadcn tokens). Use
  `<Field label htmlFor hint>` + `<Input id .../>` for labeled text fields; pass
  `className="text-right"` for RTL text, `dir="ltr"` for phones/emails/codes.
  Used by the auth pages and the category name field. Note: no `tailwind-merge`,
  so a `className` can't override a conflicting base utility (e.g. `rounded-3xl`
  won't beat the base `rounded-xl`) — AddTransactionSheet's bespoke large
  amount/note fields stay as raw `<input>` for that reason. `Calendar.tsx` (Jalali month grid,
  Saturday-first, dimmed Fridays, today ring, RTL nav; ISO in/out) and
  `DatePicker.tsx` (default export: field + framer-motion popover holding
  `Calendar`, closes on Escape/outside-click). Both speak ISO `"YYYY-MM-DD"`
  strings (or `null`), not JS `Date`. `DatePicker` props: `value`, `onChange`,
  `placeholder`, `clearable`, `weekday`, `min`, `max`, `disabled`, `data-testid`.
  `Combobox.tsx` (named export, adapted from vibefarsi) — the app's **select**:
  a searchable, RTL-aware dropdown. Props: `options: {value,label}[]`, `value`
  (the selected option's `value`), `onChange(value)` (emits the value, not the
  label), `placeholder`, `emptyText`, `strict` (snap free text to a match or
  revert on blur), `id`/`name`/`disabled`/`data-testid`/`aria-*`. It folds
  Persian/Arabic char + ZWNJ variants when matching, and portals its listbox to
  `document.body` (same reason as DatePicker). For value≠label selects build
  `{value: String(id), label: name}` and parse the value back in `onChange`;
  for an "all"/empty choice add `{value: "", label}`. Styled with app tokens.
- `app/` — `Router.tsx` (public `/login`,`/register`,`/otp`; onboarding `/onboarding`;
  protected `/`,`/transactions`,`/insights`,`/settings`), `RequireAuth.tsx`,
  `RequireOnboarded.tsx` (redirects logged-in but not-onboarded users to `/onboarding`;
  mirrors `RequireAuth`), `AppShell.tsx` (RTL layout, nav, "+" trigger wired to the
  add sheet), `BottomNav.tsx`.
  The `/onboarding` route renders outside `AppShell` — full-screen, no bottom nav.
- `features/` — `transactions/` (`AddTransactionSheet.tsx` create+edit via optional
  `transaction` prop, `CategoryPicker.tsx`, `TransactionList.tsx`+`groupByJalaliDate`,
  `TransactionFilters.tsx`), `categories/` (`useCategories.ts`, `ManageCategories.tsx`,
  `presets.ts` — shared category preset constants used by both the onboarding wizard
  and `ManageCategories`), `summary/` (`useSummary.ts`, `SummaryCards.tsx`,
  `SpendingDonut.tsx`, `TrendBars.tsx` + `bucketByJalaliMonth.ts`),
  `insights/` (`RangePicker.tsx`, `computeCategoryShares.ts`, `CategoryBreakdown.tsx`),
  `onboarding/` (`OnboardingWizard.tsx` — see Onboarding & income below),
  `recurring/` (`useRecurring.ts`, `RecurringManagerSheet.tsx`, `RecurringForm.tsx`
  — see Recurring expenses below).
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
- **Amount entry goes through `useAmountInput`** (`lib/amountInput.ts`), used by
  the transaction amount (`AddTransactionSheet`) and onboarding income
  (`OnboardingWizard`) fields. It groups thousands live in Persian digits and
  restores the caret. Bind `value={x.display}`, `onChange={x.onChange}`,
  `ref={x.ref}`; validate and call `toMinor` from `x.latin` (plain Latin), and
  seed/reset via `x.setLatin(...)`. Pass the currency's `minorUnits`
  (`CURRENCIES[code].minorUnits`), not a hardcoded decimal count.
- **Dates: store Gregorian, show Jalali.** Send `occurred_on` as Gregorian ISO to
  the API; display with `toJalali`/`formatJalaliLong`; bucket/group with
  `jalaliMonthKey`. **Never use a native `<input type="date">`** (it renders a
  Gregorian picker) — use `components/DatePicker` for all date entry; for a range,
  compose two (`from`/`to`, wiring `min`/`max` to each other).
- **Selects: use `components/Combobox`, never a native `<select>`.** All
  dropdowns go through it (currency, category filter, category image key, …).
  In tests, drive it by `fireEvent.focus` on the input then `fireEvent.mouseDown`
  the option text — not `fireEvent.change` with a value.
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

## Onboarding & income

### Routing & guard

A logged-in user who has `onboarding_completed === false` is intercepted by
`RequireOnboarded` (`src/app/RequireOnboarded.tsx`) and redirected to `/onboarding`.
The `/onboarding` page (`src/pages/Onboarding.tsx`) renders outside `AppShell` —
full-screen, no bottom nav. All other protected routes are wrapped by `RequireAuth`
and then `RequireOnboarded`.

### Onboarding wizard

`src/features/onboarding/OnboardingWizard.tsx` — a two-step wizard:
- **Step 1** (skippable): ask for a regular monthly income amount.
- **Step 2**: let the user pick categories from the catalog (returned by
  `listCategoryCatalog`) and optionally add custom ones. Zero selections are allowed.

Category preset constants (emoji, default picks, etc.) live in
`src/features/categories/presets.ts` and are imported by both the wizard and
`ManageCategories`.

On submit, the wizard calls `postOnboarding` (`src/api/onboarding.ts`), then
refreshes the user via `refreshUser()` so `onboarding_completed` flips and routing
unblocks.

### Income sync on Home mount

`src/pages/Home.tsx` calls `syncIncome` (`src/api/onboarding.ts`) once on mount
when the user has `monthly_income` set. The frontend computes:
- `month_key` — current Jalali month as `"YYYY-M"` (via `jalaliMonthKey` from `lib/dates.ts`).
- `occurred_on` — Gregorian ISO date of the first day of that Jalali month (via
  `jalaliToISO` from `lib/dates.ts`).

After the sync call returns, Home reloads the summary and recent transactions so the
income row is reflected immediately.

Home also displays the user's monthly income reference number (Persian-formatted,
minor-unit → display) under `data-testid="monthly-income"` (i18n key
`home.monthly_income`). This number respects the same hide/show toggle used for
balance amounts.

## PWA install reminder

The app is an installable PWA (configured via `vite-plugin-pwa` in
`vite.config.ts` — manifest, icons, service worker). The "add to home screen"
reminder lives in `src/lib/install.ts` (logic + `useInstallPrompt` hook) and
`src/components/InstallPrompt.tsx` (the dismissible banner, rendered in
`AppShell`). Gotchas:

- Chromium fires `beforeinstallprompt` (captured for a real Install button);
  **iOS Safari fires nothing**, so that path shows manual Share → Add to Home
  Screen steps instead (`isIOSSafari()`).
- Hidden when already installed (`isStandalone()`) and for `REMIND_AFTER_DAYS`
  (14) after a dismissal, persisted in `localStorage` under
  `moneo.installPrompt.dismissedAt`.
- Pure logic (`shouldRemind`, dismissal storage) is unit-tested in
  `install.test.ts`; the component test mocks `../lib/install` to drive state.

## Mascot (Moneo)

The Home status card is `src/pages/home/MascotCard.tsx`: `getMascotStatus(income,
expense)` (exported, unit-tested) returns `{ state, src, ratio, tone }` and the card
maps `state` → i18n (`home.mascot.<state>.{title,body,alt}`) and `tone` →
`TONE_COLOR` (positive/caution/danger/neutral) for the bar + mood wash. **Use the
background-less `*-cutout.png` mascots** (transparent, floated over a soft glow +
`.mascot-shadow`, bobbing via `.mascot-float`), never the full-scene PNGs (they have a
baked-in purple background and look boxed when clipped). Cutouts were generated from
the scene PNGs with `rembg` (bria-rmbg model) + Pillow bbox-crop — regenerate the same
way if a new mood is added. Float/glow/shadow classes live in `src/index.css` and are
disabled under the `prefers-reduced-motion` block there.

## Recurring expenses

In-app recurring templates (mortgage, rent, salary) that nudge the user when a
cycle is due — no push notifications (deferred), no background scheduler.

- `useRecurring()` loads `templates` + `due` and auto-reloads on the
  `transaction-created` and `recurring-changed` window events. `Home` owns it and
  passes `due` to `pages/home/DueRecurring.tsx` (+ `DueRecurringItem.tsx`), and
  `templates` to `RecurringManagerSheet`.
- **Due section** sits on Home between `QuickActions` and the charts; renders
  nothing when empty. Confirm dispatches `open-confirm-recurring` (a
  `CustomEvent` whose `detail` is the `DueRecurringOut`); **`AppShell` listens**
  and opens the shared `AddTransactionSheet` with a `recurring` prop. That sheet
  pre-fills from the template (amount editable) and saves via `confirmRecurring`
  instead of `createTransaction`, then fires `transaction-created`. Skip calls
  `skipRecurring` directly.
- **Manage** via a third `QuickActions` button → `RecurringManagerSheet` (list +
  add/edit/delete) using `RecurringForm` (name, type toggle, amount via
  `useAmountInput`/`toMinor`, `CategoryPicker`, day-of-month). Monthly only.
- Strings under `recurring.*` (and `addTransaction.confirm_*`) in `fa.json`.
- Tests: `useRecurring.test.tsx`, `DueRecurring.test.tsx`.

## Known deferred items (see plan ledger "Deferred minors")

Sound cues use stub silent data-URIs — add real short audio to `/public` before
shipping. Recent-tx rows on Home show a category placeholder (join with
`useCategories` for names). API client has no single-flight refresh. FOUC: theme
is applied post-mount (could pre-set `data-theme` via an inline head script).
