# Grouped amount inputs — design

**Date:** 2026-12-28
**Size:** Small change

## Intent & why

The app's two price inputs — the transaction amount
(`AddTransactionSheet`) and the onboarding income (`OnboardingWizard`) —
are plain text fields that show exactly what you type. A large amount like
`1000000` renders as an unbroken run of digits that's hard to read and
easy to mis-enter. We want thousands separators inserted **live as you
type** so the value is readable while being entered.

## Goals

- Both amount fields group the integer part in threes as the user types.
- Digits and separators are Persian: `۱٬۰۰۰٬۰۰۰`, decimal `٫` (matches
  `formatMoney` / `Intl.NumberFormat("fa-IR")` used everywhere else).
- USD/CAD (2 minor units) accept a decimal point; only the integer part is
  grouped, fractional digits are clamped to the currency's `minorUnits`.
  IRR/TOMAN (0 minor units) have no decimal.
- Caret stays put when editing in the middle (count digits before the
  caret and restore), not forced to the end on every keystroke.
- Submission/validation still produce the same minor-unit integer via the
  existing `toMinor`.

## Non-goals

- No change to how amounts are **displayed** elsewhere (lists, summaries) —
  only the entry fields.
- No new currency logic, no backend changes.
- No change to the note field or any non-money input.

## Constraints

- Follow frontend conventions: Persian digits via the existing helpers,
  money reasoned in minor units, pure logic extracted and unit-tested
  (TDD, RED→GREEN).
- The two fields keep their own distinct markup/styling (one is a big
  centered 3xl field, the other has an absolute currency label) — the
  shared piece is logic, not layout.

## Approaches considered

1. **Shared `<MoneyInput>` component.** One component owning the markup.
   Rejected: the two fields look and sit very differently; forcing one
   markup would mean a pile of style props and still not fit cleanly.
2. **Shared pure formatter + a `useAmountInput` hook (chosen).** A pure
   module formats/parses the string; a thin hook holds state, derives the
   grouped display, and restores the caret against an input ref. Each
   field keeps its own `<input>` JSX and just spreads the hook's
   `value`/`onChange`/`ref`. Testable logic, no layout coupling.
3. **Format only on blur.** Simplest, no caret work. Rejected: the request
   is "easy entry" — grouping needs to be visible *while* typing.

## The how (decided)

New `frontend/src/lib/amountInput.ts`:

- `groupAmount(input: string, minorUnits: number): { display: string; latin: string }`
  - Normalize Persian→Latin digits; strip all but digits and the first
    `.`; if `minorUnits === 0`, drop the `.` and anything after; else clamp
    fractional digits to `minorUnits`.
  - `latin`: plain Latin numeric string for `toMinor` / validation
    (`""` when empty).
  - `display`: integer part grouped in threes, rendered in Persian digits
    with `٬` thousands and `٫` decimal; a trailing `.` the user just typed
    is preserved as a trailing `٫` so entry can continue.
- Unit-tested directly: grouping, Persian in/out, decimal clamping,
  0-decimal currencies, empty/partial/trailing-separator inputs.

New `useAmountInput(minorUnits)` hook (same file or `lib/`):
`{ display, latin, onChange, ref, setLatin }`. `onChange` reformats and
restores the caret by counting digit characters left of the caret.
`setLatin` seeds the field (used by `AddTransactionSheet` edit mode).

Wiring:
- `AddTransactionSheet` — replace `amountStr` state with the hook; `value`
  → `display`, validate/submit from `latin`; edit-mode effect seeds via
  `setLatin(String(fromMinor(...)))`.
- `OnboardingWizard` — same swap for `incomeStr`; `handleNext` uses `latin`.

## Left to the builder

- Exact caret-restoration implementation and whether the hook lives in
  `amountInput.ts` or a separate `hooks` file.
- Whether to keep the component-local `normalizePersian` helpers or route
  them through the new module.
