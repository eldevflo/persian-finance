import { describe, it, expect } from "vitest";
import { categoryEmoji, FALLBACK_CATEGORY_EMOJI } from "./categoryIcons";

// The backend seed (backend/app/seed.py) ships exactly these image_keys.
const SEED_KEYS = [
  "cart_groceries",
  "fork_and_knife",
  "bus_and_metro",
  "house_key",
  "lightning_bolt",
  "shopping_bag",
  "stethoscope",
  "popcorn_movie",
  "money_briefcase",
  "gift_box",
  "question_mark",
];

describe("categoryEmoji", () => {
  it("maps every backend seed image_key to a real (non-fallback) emoji", () => {
    for (const key of SEED_KEYS) {
      expect(categoryEmoji(key)).not.toBe(FALLBACK_CATEGORY_EMOJI);
    }
  });

  it("returns the fallback pin for unknown or empty keys", () => {
    expect(categoryEmoji("nonsense")).toBe(FALLBACK_CATEGORY_EMOJI);
    expect(categoryEmoji("")).toBe(FALLBACK_CATEGORY_EMOJI);
    expect(categoryEmoji(null)).toBe(FALLBACK_CATEGORY_EMOJI);
  });
});
