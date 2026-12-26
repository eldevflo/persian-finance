# Adopt vibefarsi Combobox as the app's select component

Source: https://vibefarsi.ir/components/combobox — use it for all selects.

## Tasks
- [x] Add `frontend/src/components/Combobox.tsx` adapted to our conventions.
- [x] TDD: `Combobox.test.tsx` (6 tests, RED→GREEN).
- [x] Migrate Settings currency `<select>` → Combobox.
- [x] Migrate TransactionFilters category `<select>` → Combobox.
- [x] Migrate ManageCategories image-key `<select>` → Combobox.
- [x] Update affected tests (Settings, TransactionList) to drive the combobox.
- [x] Verify: `npx vitest run` (115 pass), `npx tsc --noEmit` (clean), build OK.
- [x] Update finance-frontend skill to document the Combobox convention.

## Review
- New shared `Combobox` (named export) replaces every native `<select>`. API:
  `{value,label}[]` options, controlled `value`/`onChange(value)` (emits value,
  not label), `placeholder`, `emptyText`, `strict`, `id`/`name`/`disabled`/
  `data-testid`/`aria-*`. Searchable with Persian/Arabic char + ZWNJ folding.
- Adapted from upstream: dropped `@/lib/float`+`cn`; portals the listbox to
  `document.body` with trigger-aligned fixed positioning (DatePicker pattern);
  our tokens (`bg-background`/`border-border`/`bg-card`/`bg-accent`/`text-muted`).
- Gotcha fixed: `scrollIntoView` is absent in jsdom → optional-chained the call.
- No memory saved — the convention now lives in the finance-frontend skill.
