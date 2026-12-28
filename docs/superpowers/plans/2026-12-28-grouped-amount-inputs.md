# Grouped Amount Inputs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the two amount-entry fields (transaction amount, onboarding income) group thousands live in Persian digits as the user types.

**Architecture:** A pure formatter (`groupAmount`) turns raw field text into a grouped Persian display string plus a plain-Latin value; a thin `useAmountInput` hook holds state, derives the display, and restores the caret against an input ref. Each field keeps its own JSX and spreads the hook's `value`/`onChange`/`ref`; validation and submission read the hook's Latin value through the existing `toMinor`.

**Tech Stack:** React + TypeScript, Vitest 3 + React Testing Library (jsdom), run from `frontend/`.

**Spec:** `docs/superpowers/specs/2026-12-28-grouped-amount-inputs-design.md`

## Global Constraints

- Persian digits and separators via the app's conventions: thousands `٬` (U+066C), decimal `٫` (U+066B), digits ۰–۹ — matching `Intl.NumberFormat("fa-IR")` used by `formatMoney`.
- Money is reasoned in minor units; the Latin value feeds the existing `toMinor(input, currency)` unchanged.
- Decimal places come from `CURRENCIES[code].minorUnits` (IRR/TOMAN = 0, CAD/USD = 2). Never hardcode decimal counts.
- Pure logic is extracted and unit-tested directly; follow TDD (RED→GREEN).
- Run Vitest from `frontend/` (`npx vitest run`), never the repo root.
- No user-facing string is hardcoded; this change adds no new copy.

## Review Focus

- **Pasting a pre-grouped or mixed-digit value** (e.g. `۱٬۲۳۴` or `1,234`): must re-parse to `1234`, not break — covered in Task 1 tests.
- **Multiple decimal points typed** (`12.3.4`): keep only the first `.`; covered in Task 1 tests.
- **Fractional entry on a 0-decimal currency** (typing `.` under IRR): the `.` and anything after is dropped; covered in Task 1 tests.
- **More fractional digits than the currency allows** (`12.999` under USD): clamp to `minorUnits`; covered in Task 1 tests.
- **Leading zeros / lone separator** (`007`, `.`, `٫`): produce a sane display and a Latin value `toMinor` accepts or that validation treats as invalid; covered in Task 1 tests.

---

### Task 1: `groupAmount` pure formatter

**Files:**
- Create: `frontend/src/lib/amountInput.ts`
- Test: `frontend/src/lib/amountInput.test.ts`

**Interfaces:**
- Consumes: nothing (standalone; may import digit constants but keep self-contained).
- Produces: `groupAmount(input: string, minorUnits: number): { display: string; latin: string }`.
  - `latin`: plain Latin numeric string suitable for `parseFloat`/`toMinor`; `""` for empty.
  - `display`: integer part grouped in threes, Persian digits, `٬` thousands, `٫` decimal; preserves a trailing decimal separator the user just typed.

- [ ] **Step 1: Write the failing tests**

```ts
import { describe, it, expect } from "vitest";
import { groupAmount } from "./amountInput";

describe("groupAmount", () => {
  it("groups integers in Persian digits (0-decimal currency)", () => {
    expect(groupAmount("1000000", 0)).toEqual({ display: "۱٬۰۰۰٬۰۰۰", latin: "1000000" });
  });
  it("returns empty for empty input", () => {
    expect(groupAmount("", 0)).toEqual({ display: "", latin: "" });
  });
  it("normalizes Persian digits in the input", () => {
    expect(groupAmount("۱۲۳۴", 0)).toEqual({ display: "۱٬۲۳۴", latin: "1234" });
  });
  it("re-parses a pre-grouped / comma value", () => {
    expect(groupAmount("1,234", 0)).toEqual({ display: "۱٬۲۳۴", latin: "1234" });
    expect(groupAmount("۱٬۲۳۴", 0)).toEqual({ display: "۱٬۲۳۴", latin: "1234" });
  });
  it("drops the decimal for a 0-decimal currency", () => {
    expect(groupAmount("12.5", 0)).toEqual({ display: "۱۲", latin: "12" });
  });
  it("groups the integer part only and uses ٫ for decimals (2-decimal)", () => {
    expect(groupAmount("1234.56", 2)).toEqual({ display: "۱٬۲۳۴٫۵۶", latin: "1234.56" });
  });
  it("clamps fractional digits to minorUnits", () => {
    expect(groupAmount("12.999", 2)).toEqual({ display: "۱۲٫۹۹", latin: "12.99" });
  });
  it("keeps only the first decimal point", () => {
    expect(groupAmount("12.3.4", 2)).toEqual({ display: "۱۲٫۳۴", latin: "12.34" });
  });
  it("preserves a trailing decimal separator while typing", () => {
    expect(groupAmount("12.", 2)).toEqual({ display: "۱۲٫", latin: "12." });
  });
  it("strips leading zeros but keeps a single zero", () => {
    expect(groupAmount("007", 0)).toEqual({ display: "۷", latin: "7" });
    expect(groupAmount("0", 0)).toEqual({ display: "۰", latin: "0" });
  });
  it("handles a lone decimal separator as zero-point", () => {
    expect(groupAmount(".", 2)).toEqual({ display: "۰٫", latin: "0." });
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd frontend && npx vitest run src/lib/amountInput.test.ts`
Expected: FAIL — `groupAmount` is not defined.

- [ ] **Step 3: Implement `groupAmount(input, minorUnits)` in `frontend/src/lib/amountInput.ts`**

Normalize Persian→Latin digits, strip everything except `0-9` and `.`, keep only the first `.`. If `minorUnits === 0`, discard the `.` and any fraction. Else clamp the fraction to `minorUnits` chars. Strip leading zeros from the integer part (leaving a single `0` when all zeros, `""` when there's a fraction/trailing dot and no integer → treat as `0`). Build `latin` from the cleaned integer + (`.` + fraction when present or a trailing dot was typed). Build `display` by grouping the integer in threes, mapping Latin→Persian digits, joining groups with `٬`, and appending `٫` + Persian fraction (or a trailing `٫`) when applicable. Decide leading-zero/lone-separator exact outputs to match the Step 1 assertions.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd frontend && npx vitest run src/lib/amountInput.test.ts`
Expected: PASS (all cases).

- [ ] **Step 5: Commit**

```bash
git add frontend/src/lib/amountInput.ts frontend/src/lib/amountInput.test.ts
git commit -m "feat(frontend): add groupAmount formatter for grouped amount entry"
```

---

### Task 2: `useAmountInput` hook

**Files:**
- Modify: `frontend/src/lib/amountInput.ts` (add the hook alongside the formatter)
- Test: `frontend/src/lib/amountInput.test.ts` (add a hook describe block)

**Interfaces:**
- Consumes: `groupAmount` (Task 1).
- Produces: `useAmountInput(minorUnits: number): { display: string; latin: string; ref: RefObject<HTMLInputElement>; onChange: (e: ChangeEvent<HTMLInputElement>) => void; setLatin: (value: string) => void }`.
  - `display` is the controlled `value` for the input; `latin` feeds validation/`toMinor`.
  - `onChange` reformats via `groupAmount` and restores the caret by counting digit characters left of the caret.
  - `setLatin` seeds the field from a known Latin value (edit mode / reset); passing `""` clears it.

- [ ] **Step 1: Write the failing tests**

Use `@testing-library/react`'s `renderHook` and `act`. Cover: initial state is empty; `onChange` with a synthetic event whose `target.value` is `"1000000"` yields `display === "۱٬۰۰۰٬۰۰۰"` and `latin === "1000000"`; `setLatin("1234")` yields `display === "۱٬۲۳۴"`; `setLatin("")` clears to empty.

```ts
import { renderHook, act } from "@testing-library/react";
import { useAmountInput } from "./amountInput";

it("formats on change and exposes the latin value", () => {
  const { result } = renderHook(() => useAmountInput(0));
  act(() => {
    result.current.ref.current = document.createElement("input");
    result.current.onChange({ target: result.current.ref.current, ...({} as any) });
  });
  // (set target.value before dispatch; see implementation note)
});
```

Note: set `ref.current.value = "1000000"` and pass an event object `{ target: ref.current } as ChangeEvent` so the hook reads `e.target.value`. Assert `result.current.display` / `result.current.latin`. Add a `setLatin` test and a clear test.

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd frontend && npx vitest run src/lib/amountInput.test.ts`
Expected: FAIL — `useAmountInput` is not defined.

- [ ] **Step 3: Implement `useAmountInput(minorUnits)` in `frontend/src/lib/amountInput.ts`**

Hold `latin` in state; derive `display` via `groupAmount(latin, minorUnits).display` (or store both). In `onChange`, read `e.target.value`, run `groupAmount`, count digit chars left of the old caret, set state, then in a layout effect / synchronously restore the caret to the position after that many digit chars in the new `display`. `setLatin(v)` runs `groupAmount(v, minorUnits)` and sets state. Keep the ref an `HTMLInputElement` ref.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd frontend && npx vitest run src/lib/amountInput.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/lib/amountInput.ts frontend/src/lib/amountInput.test.ts
git commit -m "feat(frontend): add useAmountInput hook with live grouping + caret restore"
```

---

### Task 3: Wire the transaction amount field

**Files:**
- Modify: `frontend/src/features/transactions/AddTransactionSheet.tsx`
- Test: `frontend/src/features/transactions/AddTransactionSheet.test.tsx` (add a grouping test; adjust existing amount-entry assertions if they assumed un-grouped text)

**Interfaces:**
- Consumes: `useAmountInput` (Task 2), `CURRENCIES` for `minorUnits`, existing `toMinor`/`fromMinor`.
- Produces: nothing new.

- [ ] **Step 1: Write the failing test**

In the existing test file, render the sheet (currency IRR via the mocked `useAuth`), type `1000000` into `data-testid="amount-input"`, and assert the input's `value` is `۱٬۰۰۰٬۰۰۰`. Also assert that saving posts `amount: 1000000` (minor units) through the existing create path mock.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx vitest run src/features/transactions/AddTransactionSheet.test.tsx`
Expected: FAIL — value is the un-grouped `1000000`.

- [ ] **Step 3: Replace the amount state with the hook**

Swap `amountStr`/`setAmountStr` for `const amount = useAmountInput(CURRENCIES[currency ?? "IRR"].minorUnits)`. Set the `<input>` `value={amount.display}`, `onChange={amount.onChange}`, `ref={amount.ref}`. Derive `isValidAmount` and the `toMinor` call from `amount.latin` (drop the local `normalizePersian`/`parseFloat` block, or feed it `amount.latin`). In the open/edit effect, replace `setAmountStr(...)` with `amount.setLatin(transaction ? String(fromMinor(transaction.amount, currency)) : "")`; in `handleClose` call `amount.setLatin("")`.

- [ ] **Step 4: Run the file's tests to verify they pass**

Run: `cd frontend && npx vitest run src/features/transactions/AddTransactionSheet.test.tsx`
Expected: PASS (new grouping test + existing tests).

- [ ] **Step 5: Commit**

```bash
git add frontend/src/features/transactions/AddTransactionSheet.tsx frontend/src/features/transactions/AddTransactionSheet.test.tsx
git commit -m "feat(frontend): group thousands in the transaction amount field"
```

---

### Task 4: Wire the onboarding income field

**Files:**
- Modify: `frontend/src/features/onboarding/OnboardingWizard.tsx`
- Test: `frontend/src/features/onboarding/OnboardingWizard.test.tsx` (add a grouping test; adjust existing income-entry assertions if any assumed un-grouped text)

**Interfaces:**
- Consumes: `useAmountInput` (Task 2), `CURRENCIES` for `minorUnits`, existing `toMinor`.
- Produces: nothing new.

- [ ] **Step 1: Write the failing test**

Render the wizard (currency IRR via mocked `useAuth`), type `5000000` into `data-testid="income-input"`, assert the input `value` is `۵٬۰۰۰٬۰۰۰`. Click `next-btn` and assert the finish payload carries `monthly_income: 5000000` (reuse however the existing test inspects `postOnboarding`).

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx vitest run src/features/onboarding/OnboardingWizard.test.tsx`
Expected: FAIL — value is un-grouped `5000000`.

- [ ] **Step 3: Replace the income state with the hook**

Swap `incomeStr`/`setIncomeStr` for `const income = useAmountInput(CURRENCIES[user?.currency ?? "IRR"].minorUnits)`. Set the `<input>` `value={income.display}`, `onChange={income.onChange}`, `ref={income.ref}`. In `handleNext`, compute from `income.latin` (reuse the existing `toMinor` try/catch, feeding `income.latin`); `handleSkip` leaves it blank. Remove the now-unused local `normalizePersian` if nothing else uses it.

- [ ] **Step 4: Run the file's tests to verify they pass**

Run: `cd frontend && npx vitest run src/features/onboarding/OnboardingWizard.test.tsx`
Expected: PASS.

- [ ] **Step 5: Full typecheck + suite, then commit**

```bash
cd frontend && npx tsc --noEmit && npx vitest run
git add frontend/src/features/onboarding/OnboardingWizard.tsx frontend/src/features/onboarding/OnboardingWizard.test.tsx
git commit -m "feat(frontend): group thousands in the onboarding income field"
```

---

### Task 5: Update the finance-frontend skill

**Files:**
- Modify: `frontend/.claude/skills/finance-frontend/SKILL.md` (or the skill's main file)

**Interfaces:**
- Consumes: nothing.
- Produces: documentation only.

- [ ] **Step 1: Document the amount-entry convention**

Add a short note under Conventions: amount entry goes through `useAmountInput`/`groupAmount` in `lib/amountInput.ts` (live Persian-digit grouping, caret restore, `minorUnits`-driven decimals); the field `value` is the grouped display, validation/`toMinor` use `.latin`. Mention both fields that use it.

- [ ] **Step 2: Commit**

```bash
git add frontend/.claude/skills/finance-frontend/
git commit -m "docs(skill): note the grouped amount-input convention"
```

---

## Notes for the executor

- The `AddTransactionSheet` amount `<input>` is `dir="ltr"`; grouped Persian digits still render correctly — keep `dir="ltr"` so the caret logic and numeric layout stay predictable. Same for the income field.
- Existing tests may have typed into these fields and read back raw values; update those assertions to the grouped display rather than weakening them.
