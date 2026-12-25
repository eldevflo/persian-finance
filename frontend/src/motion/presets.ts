/**
 * Motion presets for Apple-like polish.
 * Provides Framer Motion spring/fade variants for key UI surfaces.
 * Respects prefers-reduced-motion by collapsing all transform/translate
 * movement to no-op (opacity-only or instant) when reduced motion is requested.
 */
import type { Target, Transition } from "framer-motion";

export type MotionPresetName =
  | "cardEntrance"
  | "sheetPresent"
  | "sheetDismiss"
  | "numberCountUp"
  | "tabTransition";

export interface MotionVariantSet {
  initial?: Target;
  animate?: Target;
  exit?: Target;
  transition?: Transition;
}

// ── Normal (full-motion) presets ──────────────────────────────────────────

const NORMAL_PRESETS: Record<MotionPresetName, MotionVariantSet> = {
  cardEntrance: {
    initial: { opacity: 0, y: 24, scale: 0.96 },
    animate: { opacity: 1, y: 0, scale: 1 },
    transition: { type: "spring", stiffness: 400, damping: 30 },
  },

  sheetPresent: {
    initial: { y: "100%" },
    animate: { y: 0 },
    transition: { type: "spring", stiffness: 350, damping: 35 },
  },

  sheetDismiss: {
    initial: { y: 0 },
    exit: { y: "100%" },
    transition: { type: "spring", stiffness: 350, damping: 35 },
  },

  numberCountUp: {
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { type: "spring", stiffness: 500, damping: 40 },
  },

  tabTransition: {
    initial: { opacity: 0, x: 16 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -16 },
    transition: { type: "spring", stiffness: 400, damping: 30 },
  },
};

// ── Reduced-motion (opacity-only / instant) presets ───────────────────────

const REDUCED_PRESETS: Record<MotionPresetName, MotionVariantSet> = {
  cardEntrance: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    transition: { duration: 0.1 },
  },

  sheetPresent: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    transition: { duration: 0.1 },
  },

  sheetDismiss: {
    initial: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: 0.1 },
  },

  numberCountUp: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    transition: { duration: 0.1 },
  },

  tabTransition: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: 0.1 },
  },
};

/**
 * Returns the motion variant set for `name`.
 * Pass `reducedMotion: true` to get opacity-only / no-movement variants.
 */
export function getMotionPreset(
  name: MotionPresetName,
  reducedMotion: boolean
): MotionVariantSet {
  return reducedMotion ? REDUCED_PRESETS[name] : NORMAL_PRESETS[name];
}

/**
 * Checks `window.matchMedia('(prefers-reduced-motion: reduce)')` once at
 * call-time and returns whether reduced motion is preferred.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/**
 * React hook: reads `prefers-reduced-motion` media query and exposes a
 * `getPreset` helper pre-bound to the detected preference.
 */
export function useMotionPresets() {
  const reduced = prefersReducedMotion();
  return {
    reducedMotion: reduced,
    getPreset: (name: MotionPresetName) => getMotionPreset(name, reduced),
  };
}
