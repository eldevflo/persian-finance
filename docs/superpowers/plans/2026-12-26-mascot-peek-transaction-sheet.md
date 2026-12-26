# Mascot Peek in AddTransactionSheet — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dyno peeks above the top edge of the AddTransactionSheet, swapping between `mascot-planning.png` (expense) and `mascot-goal-reached.png` (income) with an AnimatePresence crossfade when the user toggles mode.

**Architecture:** The outer `motion.div` currently owns both `overflow-y-auto` and `max-h-[90vh]`, which clips any child positioned above its top edge. We move those constraints to an inner scroll wrapper and add an absolutely-positioned mascot container (`top-0 -translate-y-[calc(100%-8px)]`) before the scroll wrapper. The mascot swaps via `AnimatePresence mode="wait"` keyed on `kind`.

**Tech Stack:** React, Framer Motion (`AnimatePresence`, `motion.img`), Tailwind CSS, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-25-persian-finance-app-design.md`

## Global Constraints

- RTL layout; `dir="rtl"` on the sheet must be preserved.
- `prefers-reduced-motion`: when `reduced` is true, animation `duration` must be `0`.
- Mascot is decorative: `aria-hidden="true"` on its wrapper, `pointer-events-none` so it doesn't block backdrop clicks.
- Persian alt text on `<img>` for screen readers that do read it.
- Do not alter any form logic, field names, API calls, or other screens.

## Review Focus

- Mascot wrapper clips when sheet is scrolled down — the `absolute` wrapper must live outside the scroll container, not inside it.
- `AnimatePresence` exit animations require `motion.img`; a plain `<img>` will mount/unmount without exit — ensure the framer-motion test mock includes `motion.img`.
- `pointer-events-none` on the mascot wrapper must not propagate up and accidentally block the backdrop click handler.
- `reduced = true` path: both `initial` and `exit` transitions must use `duration: 0`, not just `animate`.
- The inner scroll wrapper's `max-h-[90vh]` must match the original outer constraint so the sheet height is unchanged.

---

### Task 1: Mascot peek — layout, assets, and animation

**Files:**
- Modify: `frontend/src/features/transactions/AddTransactionSheet.tsx`
- Modify: `frontend/src/features/transactions/AddTransactionSheet.test.tsx`

**Interfaces:**
- Consumes: `kind` state (`"expense" | "income"`) already in component; `reduced` from `prefersReducedMotion()`; `AnimatePresence` already imported from `framer-motion`.
- Produces: `data-testid="mascot-img"` on the mascot `<img>`, used by the new tests.

- [ ] **Step 1: Add `motion.img` to the framer-motion mock in the test file**

In `AddTransactionSheet.test.tsx`, extend the existing `vi.mock("framer-motion", ...)` block:

```ts
motion: {
  div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
    <div {...props}>{children}</div>
  ),
  img: (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img {...props} />,
},
```

- [ ] **Step 2: Write the two failing mascot tests**

Add inside the existing `describe("AddTransactionSheet", ...)`:

```ts
it("shows planning mascot in expense mode by default", async () => {
  render(<AddTransactionSheet open={true} onClose={vi.fn()} />);
  await waitFor(() => expect(screen.getByTestId("mascot-img")).toBeInTheDocument());
  const img = screen.getByTestId("mascot-img") as HTMLImageElement;
  expect(img.src).toContain("mascot-planning");
});

it("swaps to goal-reached mascot when switching to income mode", async () => {
  render(<AddTransactionSheet open={true} onClose={vi.fn()} />);
  await waitFor(() => expect(screen.getByTestId("mascot-img")).toBeInTheDocument());
  fireEvent.click(screen.getByTestId("toggle-income"));
  const img = screen.getByTestId("mascot-img") as HTMLImageElement;
  expect(img.src).toContain("mascot-goal-reached");
});
```

- [ ] **Step 3: Run the new tests to confirm they fail**

```bash
cd frontend && npx vitest run src/features/transactions/AddTransactionSheet.test.tsx
```

Expected: the two new tests FAIL (`mascot-img` not found), all existing tests PASS.

- [ ] **Step 4: Import mascot assets and add `motion.img` to framer-motion import**

At the top of `AddTransactionSheet.tsx`, add:

```ts
import mascotPlanning from "../../assets/mascot/mascot-planning.png";
import mascotGoalReached from "../../assets/mascot/mascot-goal-reached.png";
```

Extend the existing framer-motion import to include `motion` (already destructured — ensure `motion` is in scope; `AnimatePresence` is already there).

- [ ] **Step 5: Restructure the sheet layout in `AddTransactionSheet.tsx`**

Replace the outer `motion.div`'s className — remove `overflow-y-auto` and `max-h-[90vh]`:

```
// Before
className="fixed bottom-0 inset-x-0 z-50 bg-card rounded-t-3xl shadow-lg max-h-[90vh] overflow-y-auto"

// After
className="fixed bottom-0 inset-x-0 z-50 bg-card rounded-t-3xl shadow-lg"
```

Directly inside the outer `motion.div`, before the handle bar `<div>`, insert the mascot wrapper:

```tsx
{/* Mascot peek — sits above the sheet's rounded top edge */}
<div
  className="absolute inset-x-0 top-0 flex justify-center pointer-events-none"
  style={{ transform: "translateY(calc(-100% + 8px))" }}
  aria-hidden="true"
>
  <AnimatePresence mode="wait">
    <motion.img
      key={kind}
      src={kind === "expense" ? mascotPlanning : mascotGoalReached}
      alt={kind === "expense" ? "داینو برنامه‌ریز" : "داینو خوشحال"}
      data-testid="mascot-img"
      className="w-24 h-24 object-contain drop-shadow-lg"
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={{ duration: reduced ? 0 : 0.2, ease: "easeOut" }}
    />
  </AnimatePresence>
</div>
```

Then wrap the handle bar `<div>` and the form `<div>` in a single inner scroll wrapper:

```tsx
<div className="max-h-[90vh] overflow-y-auto">
  {/* Handle bar */}
  <div className="flex justify-center pt-3 pb-1">
    <div className="w-10 h-1 rounded-full bg-muted/40" />
  </div>
  <div className="px-5 pb-10 pt-2 flex flex-col gap-5">
    {/* ... all existing form content unchanged ... */}
  </div>
</div>
```

- [ ] **Step 6: Run all tests and confirm they pass**

```bash
cd frontend && npx vitest run src/features/transactions/AddTransactionSheet.test.tsx
```

Expected: all tests PASS including the two new mascot tests.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/features/transactions/AddTransactionSheet.tsx \
        frontend/src/features/transactions/AddTransactionSheet.test.tsx
git commit -m "feat(sheet): Dyno mascot peeks above AddTransactionSheet, swaps on kind toggle"
```
