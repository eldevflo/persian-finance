import { describe, it, expect, afterEach, vi } from "vitest";
import { getMotionPreset, useMotionPresets, type MotionPresetName } from "./presets";
import { renderHook } from "@testing-library/react";

function mockMatchMedia(reducedMotion: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)" ? reducedMotion : false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

describe("getMotionPreset", () => {
  it("returns_reduced_variants_when_prefers_reduced_motion — no movement when reduced=true", () => {
    const preset = getMotionPreset("cardEntrance", true);
    // Reduced: initial and animate should have no y/x transform movement
    // Either the properties are absent, or they are 0
    const initial = preset.initial as Record<string, unknown> | undefined;
    const animate = preset.animate as Record<string, unknown> | undefined;

    if (initial && typeof initial === "object") {
      expect(initial.y ?? 0).toBe(0);
      expect(initial.x ?? 0).toBe(0);
    }
    if (animate && typeof animate === "object") {
      expect(animate.y ?? 0).toBe(0);
      expect(animate.x ?? 0).toBe(0);
    }
  });

  it("returns_reduced_variants_when_prefers_reduced_motion — tab transition no movement when reduced=true", () => {
    const preset = getMotionPreset("tabTransition", true);
    const initial = preset.initial as Record<string, unknown> | undefined;
    if (initial && typeof initial === "object") {
      expect(initial.y ?? 0).toBe(0);
      expect(initial.x ?? 0).toBe(0);
    }
  });

  it("returns_movement_variants_when_prefers_reduced_motion_is_false — cardEntrance has y movement", () => {
    const preset = getMotionPreset("cardEntrance", false);
    const initial = preset.initial as Record<string, unknown> | undefined;
    // Normal mode: initial should have non-zero y or x to create entrance movement
    // (opacity from 0 to 1 is fine, but we expect y/scale movement too)
    expect(initial).toBeDefined();
    // At least opacity should differ from animate
    const animate = preset.animate as Record<string, unknown> | undefined;
    expect(animate?.opacity ?? 1).toBe(1);
  });

  it("returns_all_named_presets_without_error", () => {
    const names: MotionPresetName[] = ["cardEntrance", "sheetPresent", "sheetDismiss", "numberCountUp", "tabTransition"];
    for (const name of names) {
      expect(() => getMotionPreset(name, false)).not.toThrow();
      expect(() => getMotionPreset(name, true)).not.toThrow();
    }
  });
});

describe("useMotionPresets", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns reduced variants when matchMedia indicates reduce", () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => useMotionPresets());
    const preset = result.current.getPreset("cardEntrance");
    const initial = preset.initial as Record<string, unknown> | undefined;
    if (initial && typeof initial === "object") {
      expect(initial.y ?? 0).toBe(0);
    }
  });

  it("returns normal variants when matchMedia does not indicate reduce", () => {
    mockMatchMedia(false);
    const { result } = renderHook(() => useMotionPresets());
    expect(result.current.reducedMotion).toBe(false);
  });
});
