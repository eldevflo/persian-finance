# Login Page Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the login screen to an illustration-led layout — coin-juggler illustration on top, a card sliding up from the bottom with the form and a violet aurora button.

**Architecture:** Edit `Login.tsx` only. Replace the centered glass card with a two-zone full-screen layout: a full-bleed illustration panel (~50vh) on the app's deep-blue, and an overlapping rounded card holding the existing form. All auth logic, copy, RTL, and `data-testid`s are preserved; only markup/styling changes. The illustration is imported from `src/assets/`.

**Tech Stack:** React + Vite + TypeScript, Tailwind, existing theme tokens (`--color-card`, `--gradient-aurora`, `aurora glow` classes).

**Spec:** `docs/superpowers/specs/2026-12-26-login-redesign-design.md`

## Global Constraints

- Scope is `frontend/src/pages/Login.tsx` only — do not touch OtpLogin, Register, or auth logic.
- Preserve all existing `data-testid`s: `identifier-input`, `password-input`, `submit-btn`, `error-message`.
- Primary button keeps the violet aurora gradient (`aurora glow` classes).
- RTL (`dir="rtl"`, `lang="fa"`), Persian i18n keys, and form behavior unchanged.
- Light/dark theme must both work (card uses `--color-card`, not hardcoded white).
- Run tests with `npm test` from `frontend/`.

## Review Focus

- **Short viewports:** on a short screen the card + fields must stay reachable (content scrolls rather than clipping the button). — covered by Task 1 layout (scroll container), verified manually.
- **Missing image / alt text:** the illustration must have meaningful `alt` so the screen is not blank for screen readers / broken loads. — pinned by test in Task 1.
- **Dark mode contrast:** card surface must switch with theme, not stay white. — uses `--color-card` token; verified manually.

---

### Task 1: Redesign Login layout with illustration

**Files:**
- Add: `frontend/src/assets/login-illustration.png` (copy the approved coin-juggler art)
- Modify: `frontend/src/pages/Login.tsx`
- Test: `frontend/src/pages/Login.test.tsx`

**Interfaces:**
- Consumes: existing `useAuth().login`, `useTranslation`, `react-router-dom` `Link`/`useNavigate` (all already mocked in the test).
- Produces: same exported default `Login` component; no interface change for callers.

- [ ] **Step 1: Add the failing test** — in `Login.test.tsx`, add a test `renders_login_illustration` that renders `<Login />` and asserts an image with an accessible name is present: `expect(screen.getByRole("img", { name: /.+/ })).toBeInTheDocument();`

- [ ] **Step 2: Run it to verify it fails**

Run: `npm test -- Login`
Expected: FAIL — no `img` role found (current page has no illustration).

- [ ] **Step 3: Copy the illustration asset**

Copy the approved art to `frontend/src/assets/login-illustration.png` (source: `/Users/elena/.claude/image-cache/9cb92cf8-9f14-41d7-b5bf-98551af3a489/3.png`).

- [ ] **Step 4: Rewrite `Login.tsx` markup**

Keep all state, handlers, imports, i18n keys, and `data-testid`s. Change only the returned JSX to:
- A full-screen flex column (`min-h-screen`, `overflow-y-auto`), `dir="rtl" lang="fa"`.
- Top panel: deep-blue background, ~50vh, containing an `<img>` of the imported illustration with a translated `alt` (reuse an existing key or the app title `دخل و خرج`), object-contain/cover so the art fills the panel.
- Bottom card: `bg-card` surface, large rounded top corners (`rounded-t-[2rem]`), negative top margin so it overlaps the illustration, padding, holding title → fields → button → links exactly as today.
- Primary submit button keeps `aurora glow` classes and `data-testid="submit-btn"`.

- [ ] **Step 5: Run the full suite**

Run: `npm test`
Expected: PASS — the two existing Login tests and the new illustration test all pass.

- [ ] **Step 6: Typecheck/build**

Run: `npm run build`
Expected: no TypeScript errors (asset import resolves).

- [ ] **Step 7: Commit**

```bash
git add frontend/src/pages/Login.tsx frontend/src/pages/Login.test.tsx frontend/src/assets/login-illustration.png docs/superpowers/specs/2026-12-26-login-redesign-design.md docs/superpowers/plans/2026-12-26-login-redesign.md
git commit -m "feat(frontend): illustration-led login redesign"
```
