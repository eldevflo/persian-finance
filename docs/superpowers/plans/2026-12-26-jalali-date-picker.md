# Jalali Date Picker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the three native `<input type="date">` sites with a Jalali (Persian) calendar date picker modeled on vibefarsi, styled to the app's own tokens.

**Architecture:** A `DatePicker` field opens a framer-motion popover holding a `Calendar` month grid. Both components speak ISO `"YYYY-MM-DD"` strings (not JS `Date`) and rely on pure integer Jalali↔Gregorian helpers added to `lib/dates.ts` (backed by `jalaali-js`), avoiding timezone shifts. The two from/to sites compose two single pickers.

**Tech Stack:** React + Vite + TypeScript, `jalaali-js`, framer-motion, lucide-react, react-i18next, Tailwind (app tokens), Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-26-jalali-date-picker-design.md`

## Global Constraints

- Imports are **relative** — no `@/` alias.
- Dates crossing component boundaries are ISO `"YYYY-MM-DD"` strings or `null`.
- All Jalali↔Gregorian conversion uses integer y/m/d math via `jalaali-js`; a `Date` object is constructed **only** to read a weekday, from local y/m/d components (never by parsing an ISO string).
- Persian digits via existing `toPersianDigits`. Styling uses app tokens only (`aurora`, `glass`, `text-foreground`, `text-muted`, `border-border`, `bg-card`, `ring-accent`, `bg-background`) — no shadcn tokens, no `cn`/`clsx`.
- Motion respects `prefersReducedMotion()` from `src/motion/presets.ts`.
- New UI strings live under a `datePicker` key in `src/locales/fa.json`.
- TDD: write the failing test first, see it fail, implement, see it pass, commit.

## Review Focus

- **Leap-year Esfand length** — Jalali 1403 Esfand has 30 days; a non-leap Esfand has 29. Covered in Task 2 (`jalaliMonthLength`) and Task 3 (grid cell count).
- **Month-boundary navigation** — paging from Farvardin (month 1) back wraps to Esfand of the previous year and vice versa. Covered in Task 3.
- **min/max day disabling at the boundary** — a day equal to `min` or `max` is selectable; one past it is disabled. Covered in Task 3.
- **Clear with `clearable={false}`** — the ✕ must never render and `null` can't be emitted from AddTransactionSheet. Covered in Task 4.
- **Outside-click vs inside-click** — clicking a day (inside the popover/field subtree) must not be treated as an outside-click that closes before selection registers. Covered in Task 4.

---

### Task 1: Jalali name arrays + `todayISO`

**Files:**
- Modify: `frontend/src/lib/dates.ts`
- Test: `frontend/src/lib/dates.test.ts`

**Interfaces:**
- Produces:
  - `JALALI_MONTH_NAMES: readonly string[]` (export the existing internal const)
  - `JALALI_WEEKDAYS_SHORT: readonly string[]` — `["ش","ی","د","س","چ","پ","ج"]` (Saturday→Friday)
  - `JALALI_WEEKDAYS_LONG: readonly string[]` — `["شنبه","یک‌شنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنج‌شنبه","جمعه"]`
  - `todayISO(): string`

- [ ] **Step 1: Write failing tests**

```ts
import { JALALI_MONTH_NAMES, JALALI_WEEKDAYS_SHORT, JALALI_WEEKDAYS_LONG, todayISO } from "./dates";

test("month and weekday name arrays have expected lengths and order", () => {
  expect(JALALI_MONTH_NAMES).toHaveLength(12);
  expect(JALALI_MONTH_NAMES[0]).toBe("فروردین");
  expect(JALALI_WEEKDAYS_SHORT).toHaveLength(7);
  expect(JALALI_WEEKDAYS_LONG[0]).toBe("شنبه"); // Saturday first
  expect(JALALI_WEEKDAYS_LONG[6]).toBe("جمعه"); // Friday last
});

test("todayISO returns a YYYY-MM-DD string for today", () => {
  const now = new Date();
  const expected = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  expect(todayISO()).toBe(expected);
});
```

- [ ] **Step 2: Run to verify fail** — `cd frontend && npx vitest run src/lib/dates.test.ts` → FAIL (exports not found).
- [ ] **Step 3: Implement** — export the existing `JALALI_MONTH_NAMES`; add the two weekday arrays and `todayISO()` (moved from `AddTransactionSheet`'s local copy).
- [ ] **Step 4: Run to verify pass** — same command → PASS.
- [ ] **Step 5: Commit** — `git add frontend/src/lib/dates.ts frontend/src/lib/dates.test.ts && git commit -m "feat(frontend): export Jalali name arrays and todayISO"`

---

### Task 2: ISO↔Jalali conversion helpers

**Files:**
- Modify: `frontend/src/lib/dates.ts`
- Test: `frontend/src/lib/dates.test.ts`

**Interfaces:**
- Consumes: `jalaali-js` (`toJalaali`, `toGregorian`, `jalaaliMonthLength`), Task 1 name arrays, `toPersianDigits`.
- Produces:
  - `toJalaliParts(iso: string): { jy: number; jm: number; jd: number }`
  - `jalaliToISO(jy: number, jm: number, jd: number): string`
  - `jalaliMonthLength(jy: number, jm: number): number`
  - `jalaliWeekdayIndex(iso: string): number` — 0=Saturday … 6=Friday
  - `formatJalaliLong(iso: string, opts?: { weekday?: boolean }): string`

- [ ] **Step 1: Write failing tests**

```ts
import { toJalaliParts, jalaliToISO, jalaliMonthLength, jalaliWeekdayIndex, formatJalaliLong } from "./dates";

test("ISO↔Jalali round-trips", () => {
  expect(toJalaliParts("2024-03-20")).toEqual({ jy: 1403, jm: 1, jd: 1 }); // Farvardin 1, 1403
  expect(jalaliToISO(1403, 1, 1)).toBe("2024-03-20");
});

test("jalaliMonthLength handles leap Esfand", () => {
  expect(jalaliMonthLength(1403, 12)).toBe(30); // 1403 is leap
  expect(jalaliMonthLength(1404, 12)).toBe(29);
});

test("jalaliWeekdayIndex is Saturday=0..Friday=6", () => {
  // 2024-03-20 (Farvardin 1, 1403) is a Wednesday → index 4
  expect(jalaliWeekdayIndex("2024-03-20")).toBe(4);
});

test("formatJalaliLong with and without weekday", () => {
  expect(formatJalaliLong("2024-03-20", { weekday: false })).toBe("۱ فروردین ۱۴۰۳");
  expect(formatJalaliLong("2024-03-20", { weekday: true })).toBe("چهارشنبه، ۱ فروردین ۱۴۰۳");
});
```

- [ ] **Step 2: Run to verify fail** — `cd frontend && npx vitest run src/lib/dates.test.ts` → FAIL.
- [ ] **Step 3: Implement** — `toJalaliParts` via `parseISO` + `jalaaliConvert`; `jalaliToISO` via `toGregorian` + existing ISO padding; `jalaliMonthLength` wraps `jalaaliMonthLength`; `jalaliWeekdayIndex` builds `new Date(gy, gm-1, gd)` from `toGregorian` parts and returns `(d.getDay() + 1) % 7`; `formatJalaliLong` composes weekday-long + Persian day + month name + Persian year.
- [ ] **Step 4: Run to verify pass** — same command → PASS.
- [ ] **Step 5: Commit** — `git add frontend/src/lib/dates.ts frontend/src/lib/dates.test.ts && git commit -m "feat(frontend): add ISO↔Jalali conversion helpers"`

---

### Task 3: `Calendar` month-grid component

**Files:**
- Create: `frontend/src/components/Calendar.tsx`
- Test: `frontend/src/components/Calendar.test.tsx`

**Interfaces:**
- Consumes: Task 2 helpers, Task 1 arrays, `toPersianDigits`, `lucide-react` (`ChevronRight`, `ChevronLeft`).
- Produces:

```ts
export interface CalendarProps {
  value: string | null;                 // ISO or null
  onChange: (iso: string) => void;
  min?: string;                          // ISO
  max?: string;                          // ISO
  markWeekend?: boolean;                 // default true, dims Fridays
  className?: string;
}
export function Calendar(props: CalendarProps): JSX.Element;
```

Behavior: view state `{ jy, jm }` seeded from `value ?? today`; header shows `JALALI_MONTH_NAMES[jm-1]` + Persian year with RTL prev/next buttons (`ChevronRight` = previous, `ChevronLeft` = next); grid is 7 columns, `JALALI_WEEKDAYS_SHORT` header row, `jalaliWeekdayIndex` of day 1 as leading-blank offset, `jalaliMonthLength` cells; each day button: selected → `aurora` + white text, today (unselected) → `ring-1 ring-accent/40`, Friday (col 6, unselected) → dimmed when `markWeekend`, disabled when `< min` or `> max` (string compare on ISO is valid for `YYYY-MM-DD`). Clicking a day calls `onChange(jalaliToISO(...))`.

- [ ] **Step 1: Write failing tests**

```tsx
import { render, screen, fireEvent } from "@testing-library/react";
import { Calendar } from "./Calendar";

test("renders the Jalali month of the given value with correct day count", () => {
  render(<Calendar value="2024-03-20" onChange={() => {}} />); // Farvardin 1403 (31 days)
  expect(screen.getByText("فروردین ۱۴۰۳")).toBeInTheDocument();
  expect(screen.getByRole("gridcell", { name: /۳۱/ })).toBeInTheDocument();
});

test("clicking a day emits the ISO date", () => {
  const onChange = vi.fn();
  render(<Calendar value="2024-03-20" onChange={onChange} />);
  fireEvent.click(screen.getByRole("gridcell", { name: /^۱۵/ }));
  expect(onChange).toHaveBeenCalledWith("2024-04-03"); // Farvardin 15, 1403
});

test("next/prev navigation wraps across the year boundary", () => {
  render(<Calendar value="2024-03-20" onChange={() => {}} />); // Farvardin 1403
  fireEvent.click(screen.getByLabelText("ماه قبل"));
  expect(screen.getByText("اسفند ۱۴۰۲")).toBeInTheDocument(); // wraps to prev year
});

test("days outside min/max are disabled, boundary day is enabled", () => {
  render(<Calendar value="2024-03-20" min="2024-03-25" onChange={() => {}} />);
  expect(screen.getByRole("gridcell", { name: /^۱ / })).toBeDisabled();      // Farvardin 1 < min
  expect(screen.getByRole("gridcell", { name: /^۶ / })).not.toBeDisabled();  // Farvardin 6 == 2024-03-25
});
```

- [ ] **Step 2: Run to verify fail** — `cd frontend && npx vitest run src/components/Calendar.test.tsx` → FAIL (module not found).
- [ ] **Step 3: Implement `Calendar`** in `frontend/src/components/Calendar.tsx` per the behavior above. Day buttons use `role="gridcell"` with `aria-label` = `"<persian day> <month name>"` so tests can target them; prev/next buttons use `aria-label` `"ماه قبل"` / `"ماه بعد"`.
- [ ] **Step 4: Run to verify pass** — same command → PASS.
- [ ] **Step 5: Commit** — `git add frontend/src/components/Calendar.tsx frontend/src/components/Calendar.test.tsx && git commit -m "feat(frontend): add Jalali Calendar month grid"`

---

### Task 4: `DatePicker` field + popover

**Files:**
- Create: `frontend/src/components/DatePicker.tsx`
- Modify: `frontend/src/locales/fa.json`
- Test: `frontend/src/components/DatePicker.test.tsx`

**Interfaces:**
- Consumes: Task 3 `Calendar`, `formatJalaliLong`, `prefersReducedMotion`/`getMotionPreset` from `src/motion/presets.ts`, framer-motion, `lucide-react` (`CalendarDays`, `X`), `react-i18next`.
- Produces:

```ts
export interface DatePickerProps {
  value: string | null;
  onChange: (iso: string | null) => void;
  placeholder?: string;
  clearable?: boolean;   // default true
  weekday?: boolean;     // default true
  min?: string;
  max?: string;
  disabled?: boolean;
  "data-testid"?: string;
}
export default function DatePicker(props: DatePickerProps): JSX.Element;
```

Behavior: field is a `<button aria-haspopup="dialog" aria-expanded>` showing `CalendarDays` + (`formatJalaliLong(value, { weekday })` or `placeholder`), plus a `✕` (label from `t("datePicker.clear")`) only when `clearable && value`. Toggling opens a framer-motion popover (`role="dialog"`) containing `<Calendar>`; selecting a day calls `onChange(iso)` and closes. Outside mousedown and Escape close it; a ref on the root wrapper distinguishes inside clicks. Respects `prefersReducedMotion()`.

- [ ] **Step 1: Write failing tests**

```tsx
import { render, screen, fireEvent } from "@testing-library/react";
import DatePicker from "./DatePicker";

test("shows placeholder when empty and opens the calendar on click", () => {
  render(<DatePicker value={null} onChange={() => {}} placeholder="انتخاب تاریخ" />);
  fireEvent.click(screen.getByText("انتخاب تاریخ"));
  expect(screen.getByRole("dialog")).toBeInTheDocument();
});

test("selecting a day emits ISO and closes", () => {
  const onChange = vi.fn();
  render(<DatePicker value="2024-03-20" onChange={onChange} />);
  fireEvent.click(screen.getByRole("button", { name: /فروردین ۱۴۰۳/ })); // open
  fireEvent.click(screen.getByRole("gridcell", { name: /^۱۵/ }));
  expect(onChange).toHaveBeenCalledWith("2024-04-03");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("clear button emits null; hidden when clearable=false", () => {
  const onChange = vi.fn();
  const { rerender } = render(<DatePicker value="2024-03-20" onChange={onChange} />);
  fireEvent.click(screen.getByLabelText("پاک کردن"));
  expect(onChange).toHaveBeenCalledWith(null);
  rerender(<DatePicker value="2024-03-20" onChange={onChange} clearable={false} />);
  expect(screen.queryByLabelText("پاک کردن")).not.toBeInTheDocument();
});

test("Escape closes the popover", () => {
  render(<DatePicker value="2024-03-20" onChange={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: /فروردین ۱۴۰۳/ }));
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
```

- [ ] **Step 2: Run to verify fail** — `cd frontend && npx vitest run src/components/DatePicker.test.tsx` → FAIL.
- [ ] **Step 3: Implement `DatePicker`** and add `fa.json` keys `datePicker.placeholder` ("انتخاب تاریخ"), `datePicker.clear` ("پاک کردن"), `datePicker.prev_month` ("ماه قبل"), `datePicker.next_month` ("ماه بعد"). Default `placeholder` reads `t("datePicker.placeholder")`.
- [ ] **Step 4: Run to verify pass** — same command → PASS.
- [ ] **Step 5: Commit** — `git add frontend/src/components/DatePicker.tsx frontend/src/locales/fa.json frontend/src/components/DatePicker.test.tsx && git commit -m "feat(frontend): add Jalali DatePicker field with popover"`

---

### Task 5: Wire `AddTransactionSheet` to `DatePicker`

**Files:**
- Modify: `frontend/src/features/transactions/AddTransactionSheet.tsx`
- Test: `frontend/src/features/transactions/AddTransactionSheet.test.tsx`

**Interfaces:**
- Consumes: Task 4 `DatePicker`, Task 1 `todayISO`.

- [ ] **Step 1: Update the test** — change the date interaction from setting a native `type="date"` value to opening the picker (click the `data-testid="date-input"` field) and clicking a day, then assert the created/updated transaction carries the expected `occurred_on`. Keep all other assertions.
- [ ] **Step 2: Run to verify fail** — `cd frontend && npx vitest run src/features/transactions/AddTransactionSheet.test.tsx` → FAIL.
- [ ] **Step 3: Implement** — replace the native input + Jalali overlay hint (current lines ~279–301) with `<DatePicker value={dateISO} onChange={(iso) => setDateISO(iso ?? todayISO())} clearable={false} data-testid="date-input" />`; remove the local `todayISO` and import it from `../../lib/dates`; drop the now-unused `toJalali` import if no longer used.
- [ ] **Step 4: Run to verify pass** — same command → PASS.
- [ ] **Step 5: Commit** — `git add frontend/src/features/transactions/AddTransactionSheet.tsx frontend/src/features/transactions/AddTransactionSheet.test.tsx && git commit -m "feat(frontend): use Jalali DatePicker in AddTransactionSheet"`

---

### Task 6: Wire `TransactionFilters` to two `DatePicker`s

**Files:**
- Modify: `frontend/src/features/transactions/TransactionFilters.tsx`
- Test: `frontend/src/features/transactions/TransactionFilters.test.tsx` (create if absent)

**Interfaces:**
- Consumes: Task 4 `DatePicker`.

- [ ] **Step 1: Write/update failing test** — render with a category list; open the "from" picker (`data-testid="filter-from"`), pick a day, assert `onFilterChange` called with `from` set; then clear it and assert `from` is removed from the query object.
- [ ] **Step 2: Run to verify fail** — `cd frontend && npx vitest run src/features/transactions/TransactionFilters.test.tsx` → FAIL.
- [ ] **Step 3: Implement** — replace the two native inputs (lines ~88–95 and ~103–110) with `<DatePicker>` (from/to), `clearable`, passing `value={filters.from ?? null}` and `onChange` that sets the key when an ISO arrives and deletes it on `null`. Preserve `data-testid` `filter-from`/`filter-to`.
- [ ] **Step 4: Run to verify pass** — same command → PASS.
- [ ] **Step 5: Commit** — `git add frontend/src/features/transactions/TransactionFilters.tsx frontend/src/features/transactions/TransactionFilters.test.tsx && git commit -m "feat(frontend): use Jalali DatePickers in TransactionFilters"`

---

### Task 7: Wire `RangePicker` custom range to two `DatePicker`s

**Files:**
- Modify: `frontend/src/features/insights/RangePicker.tsx`
- Test: `frontend/src/features/insights/RangePicker.test.tsx` (create if absent)

**Interfaces:**
- Consumes: Task 4 `DatePicker`.

- [ ] **Step 1: Write/update failing test** — select the "custom" preset, pick a from and a to day via the pickers, click Apply, assert `onChange({ from, to })`; assert Apply stays disabled while `from > to` or either is empty.
- [ ] **Step 2: Run to verify fail** — `cd frontend && npx vitest run src/features/insights/RangePicker.test.tsx` → FAIL.
- [ ] **Step 3: Implement** — in the `preset === "custom"` branch replace the two native inputs (lines ~146–165) with `<DatePicker>` bound to `customFrom`/`customTo` (store ISO; empty becomes `""`); keep the Apply button, the `from <= to` guard, and `data-testid`s `custom-from`/`custom-to`/`apply-custom`.
- [ ] **Step 4: Run to verify pass** — same command → PASS.
- [ ] **Step 5: Commit** — `git add frontend/src/features/insights/RangePicker.tsx frontend/src/features/insights/RangePicker.test.tsx && git commit -m "feat(frontend): use Jalali DatePickers in Insights RangePicker"`

---

### Task 8: Full suite + skill update

**Files:**
- Modify: `.claude/skills/finance-frontend/SKILL.md`

- [ ] **Step 1: Run the whole frontend suite** — `cd frontend && npx vitest run` → all PASS. Fix any regressions in the touched files.
- [ ] **Step 2: Update the `finance-frontend` skill** — document the new `DatePicker`/`Calendar` components, the ISO-string contract, the `lib/dates.ts` helpers, and that date entry must use `DatePicker` (never native `type="date"`), per the project's "keep skills updated" rule.
- [ ] **Step 3: Commit** — `git add -A && git commit -m "chore(frontend): document Jalali DatePicker in finance-frontend skill"`
