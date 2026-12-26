# Login page redesign — short design

**Date:** 2026-12-26
**Scope:** `frontend/src/pages/Login.tsx` only (OTP and Register unchanged).

## Intent & why

Replace the current centered glass card login with an illustration-led
layout (reference: a top illustration + a rounded card sliding up from the
bottom). Uses the "coin-juggler" illustration whose deep-blue background and
violet accents already echo the app's Aurora palette, so the auth screen
feels branded and warm rather than clinical.

## Goals

- Illustration owns the top ~50% of the screen, full-bleed on its deep-blue
  backdrop.
- A card overlaps the illustration from the bottom with a large rounded top
  edge: title → identifier + password fields → primary button → secondary
  links (OTP, register).
- Primary button stays the app's **violet aurora** gradient (brand thread).
- All existing auth logic, Persian copy, RTL, and `data-testid`s preserved so
  behavior and tests are unchanged.

## Non-goals / anti-goals

- Not touching OtpLogin or Register (login only for now).
- Not changing auth logic, routes, i18n keys, or API calls.
- Not introducing an orange theme — the button and brand stay violet.

## Constraints

- Mobile-first (app uses a bottom nav; auth is full-screen).
- Must support existing light/dark theme system.
- RTL / Jalali / Persian conventions unchanged.

## Approaches considered

There is essentially one sensible structural approach, matching the
reference: full-bleed illustration panel on top, overlapping rounded card
below. Alternatives rejected:

- *Shared `AuthLayout` wrapper for all three auth screens* — deferred;
  scope is login-only, so a wrapper for one screen is premature. Can be
  extracted later if OTP/Register adopt the same look.
- *Orange accent pulled into card/button* — rejected; user wants the button
  to stay violet.

## Decisions (my calls)

- **Image:** saved into `frontend/src/assets/` and imported in `Login.tsx`
  (no `assets/` folder exists yet; create it). Top panel background uses the
  same deep blue so the art blends edge-to-edge.
- **Dark mode:** card surface goes dark-navy (existing card token) instead of
  white; illustration and violet button unchanged.
- **Layout:** illustration panel ~50vh, card overlaps upward via negative
  margin / rounded top corners; content scrolls if viewport is short.

## Left to the builder

- Exact vh split, overlap radius, and spacing tuned to match the reference
  feel.
- Whether the illustration panel height adapts on very tall/short viewports.
