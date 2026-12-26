# Jalali Date Picker — Design

**Date:** 2026-12-26
**Status:** Approved pending sign-off
**Area:** frontend (React + Vite + TS)

## Intent & why

Every date input in the app is a native `<input type="date">`, which renders
the **browser's Gregorian** calendar — wrong for a Persian (Jalali) finance
app. We want a Persian calendar picker, modeled on
[vibefarsi's date-picker/calendar](https://vibefarsi.ir/components/date-picker):
a field that opens a Jalali month grid in a popover, with Persian month/day
names, dimmed Fridays, a "today" ring, and RTL navigation.

## Goals

- Replace native date entry at all three sites with a Jalali calendar picker:
  - `features/transactions/AddTransactionSheet.tsx` — single date (`occurred_on`)
  - `features/transactions/TransactionFilters.tsx` — from/to filter
  - `features/insights/RangePicker.tsx` — custom from/to range
- Same look & feel as vibefarsi's calendar (Persian grid, dimmed Fridays,
  today ring, RTL chevrons), **restyled to the app's own design tokens**.
- Keep the app's existing data contract: dates stay ISO `"YYYY-MM-DD"` strings.

## Non-goals

- A range calendar (two months, drag-select). vibefarsi ships only a
  single-date picker; the two from/to sites compose **two** single pickers.
- Iranian-holiday marking (`occasion` prop). Out of scope for v1; the
  component will leave a `markWeekend` hook but not wire holidays.
- Changing the backend date format or any API.

## Anti-goals (would make this a failure even if it "works")

- Introducing a timezone bug: converting through a `Date` at UTC midnight can
  shift the day. Conversions must use plain y/m/d integers.
- Dragging in a parallel design-token / util system (shadcn `cn`, `bg-field`,
  `text-muted-foreground`, etc.) that diverges from the app's styling.

## Constraints (what the repo actually is)

- No `@/` path alias — imports are **relative**.
- No `src/components/ui/`, no shadcn, no `cn`/`clsx`/`tailwind-merge`.
  className is plain template-literal concatenation.
- Date lib is **`jalaali-js`** (already a dep); helpers live in `src/lib/dates.ts`.
- Motion is **framer-motion** via `src/motion/presets.ts` +
  `prefersReducedMotion()`; sound via `src/sound/useSound.ts`.
- Design tokens are app-specific (`src/theme/tokens.css` + `tailwind.config.ts`):
  `--color-foreground/muted/card/border`, `--color-accent/positive/negative`,
  utility classes `glass`, `aurora`, `glow`. No `primary`/`field`/`destructive`.
- i18n via `react-i18next`; strings from `src/locales/fa.json`.
- Tests: Vitest + Testing Library. Existing tests touch all three sites
  (`AddTransactionSheet.test.tsx`, etc.) and currently drive native date inputs.

## Approaches considered

1. **Faithful port.** Recreate vibefarsi `calendar.tsx` + `date-picker.tsx`
   plus adapted support libs (`lib/jalali`, `lib/float` popover, a `cn` helper),
   then restyle. — Rejected: pulls in scaffolding (cn, float portal) the repo
   doesn't otherwise use, and a second jalali lib alongside `jalaali-js`.
2. **In-house adaptation (chosen).** One `DatePicker` (field + popover
   calendar) with the *same* look/UX as vibefarsi, wired to the app's own
   conventions: `jalaali-js` directly, framer-motion for the popover, plain
   classNames, a few helpers added to `lib/dates.ts`. — Chosen: smallest new
   surface, matches the project's simplicity + motion rules.
3. **Inline sheet.** Reuse the bottom-sheet pattern instead of a popover. —
   Rejected: a full sheet for a date feels heavy on Insights/desktop and
   diverges from vibefarsi's popover UX.

**Picked #2.** (Scope: all three sites. Styling: match the app.)

## The how (decided)

### Public API — speaks ISO strings, not `Date`

```ts
interface DatePickerProps {
  value: string | null;              // ISO "YYYY-MM-DD" or null
  onChange: (iso: string | null) => void;
  placeholder?: string;
  clearable?: boolean;               // default true; shows ✕ to clear
  weekday?: boolean;                 // default true; show weekday in field label
  min?: string;                      // ISO; disables earlier days
  max?: string;                      // ISO; disables later days
  disabled?: boolean;
  "data-testid"?: string;
}
```

Working in ISO strings (not `Date`) matches every call site and sidesteps
timezone shifts. The clear button only appears when `clearable` and a value
is set (filters/range allow empty; AddTransactionSheet always has a value, so
it passes `clearable={false}`).

### New helpers in `src/lib/dates.ts` (all pure integer math via jalaali-js)

- `toJalaliParts(iso): { jy, jm, jd }`
- `jalaliToISO(jy, jm, jd): string`
- `jalaliMonthLength(jy, jm): number` (wraps `jalaaliMonthLength`)
- `jalaliWeekdayIndex(iso): number` — 0=Saturday … 6=Friday (grid order).
  Computed from a locally-constructed `Date(gy, gm-1, gd)` **for weekday only**
  (no parsing of a UTC string), mapped `(getDay() + 1) % 7`.
- `formatJalaliLong(iso, { weekday }): string` — e.g. `«شنبه، ۳۱ شهریور ۱۴۰۵»`
  or without weekday `«۳۱ شهریور ۱۴۰۵»`.
- `todayISO(): string` — centralized (AddTransactionSheet has a local copy to remove).
- Exported name arrays: `JALALI_WEEKDAYS_SHORT`, `JALALI_WEEKDAYS_LONG`
  (month names already exist internally as `JALALI_MONTH_NAMES` → export it).

Existing `toJalali(iso)`, `jalaliMonthKey`, `formatJalaliMonth`,
`toPersianDigits` stay unchanged.

### Components (new, under `src/components/`)

- **`Calendar.tsx`** — the month grid. Props mirror vibefarsi
  (`value/onChange/min/max/markWeekend/compact`) but in ISO. Internal view
  state = `{ jy, jm }`; prev/next month nav with RTL chevrons
  (`lucide-react` `ChevronRight`/`ChevronLeft`, already a dep). Renders
  `offset` blanks + days; each day a `<button>` with:
  - selected → `aurora` gradient bg + white text
  - today (not selected) → `ring-1 ring-accent/40`
  - Friday (col index 6), not selected → `text-muted/50`
  - disabled (outside min/max) → `opacity-30 cursor-not-allowed`
  - Persian digits via `toPersianDigits`.
- **`DatePicker.tsx`** — the field button (`CalendarDays` icon + formatted
  Jalali label or placeholder, optional `✕`) that toggles a popover holding
  `<Calendar>`. Popover:
  - positioned under the field (absolute, `dir="rtl"`), `z` above sheet content;
  - animated with framer-motion using a small preset, respecting
    `prefersReducedMotion()`;
  - closes on outside-click (mousedown) and Escape;
  - `role="dialog"`, `aria-haspopup="dialog"`, `aria-expanded`.

### Call-site changes

- **AddTransactionSheet** — replace the native input + Jalali overlay hint
  (lines ~279–301) with `<DatePicker value={dateISO} onChange={setDateISO}
  clearable={false} data-testid="date-input" />`. Remove the local `todayISO`
  (use the one from `lib/dates`).
- **TransactionFilters** — replace the two native inputs with two
  `<DatePicker>` (from/to), `clearable` (empty clears the filter key).
  `onChange(null)` deletes `filters.from`/`filters.to`.
- **RangePicker** — in the custom-range branch, replace the two native inputs
  with two `<DatePicker>`; keep the Apply button + `from <= to` validation.

### i18n

Add placeholder/aria keys under an `datePicker` namespace in `fa.json`
(e.g. `datePicker.placeholder`, `datePicker.clear`, `datePicker.prev_month`,
`datePicker.next_month`). Field labels at call sites keep their existing keys.

### Tests (Vitest + Testing Library)

- New `Calendar.test.tsx`: renders correct month length & weekday offset for a
  known Jalali month (incl. a leap year, e.g. 1403 Esfand = 30 days), honors
  min/max disabling, calls `onChange` with the right ISO on day click.
- New `DatePicker.test.tsx`: opens/closes (click, Escape, outside-click),
  clear button emits `null`, field shows formatted Jalali label.
- New `dates` helper tests for the added functions (ISO↔Jalali round-trip,
  weekday index, long format).
- Update the three existing site tests to drive the new picker instead of a
  native `type="date"` input (open popover → click day), preserving
  `data-testid` hooks.

Per the repo's TDD rule, helper + component tests are written before/with
their implementation.

## Left to the builder

- Exact popover offset/width and the framer-motion preset values (follow
  `motion/presets.ts` conventions).
- Whether `Calendar` lives inline in `DatePicker.tsx` or as its own file
  (design assumes its own file for testability).
- Precise `fa.json` key names/wording.
- Whether to add a subtle sound cue on day-select via `useSound` (optional;
  match existing interaction cues).
```
