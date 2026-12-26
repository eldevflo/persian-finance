import { describe, it, expect } from "vitest";
import { COLOR_MAP, sliceColor } from "./SpendingDonut";

/**
 * color_key values the backend seed assigns to default categories
 * (backend/app/seed.py). Every one must resolve to a dedicated color so
 * distinct categories never share a slice hue.
 */
const SEED_COLOR_KEYS = [
  "green",
  "orange",
  "blue",
  "brown",
  "yellow",
  "pink",
  "red",
  "purple",
  "teal",
  "coral",
  "gray",
];

describe("sliceColor", () => {
  it("has an explicit color for every seed color_key", () => {
    for (const key of SEED_COLOR_KEYS) {
      expect(COLOR_MAP, `missing color for "${key}"`).toHaveProperty(key);
    }
  });

  it("gives distinct colors to distinct seed categories regardless of order", () => {
    // Mirrors the reported bug: رستوران و کافه (orange) and مسکن (brown)
    // rendered identically because `brown` fell through to the fallback
    // palette, which collided with orange.
    const orange = sliceColor("orange", 0);
    const brown = sliceColor("brown", 1);
    expect(brown).not.toBe(orange);
  });
});
