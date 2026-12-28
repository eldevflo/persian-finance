import { describe, it, expect, beforeEach } from "vitest";
import {
  shouldRemind,
  readDismissedAt,
  recordDismissed,
  REMIND_AFTER_DAYS,
} from "./install";

const DAY = 24 * 60 * 60 * 1000;

describe("shouldRemind", () => {
  it("shows when never dismissed", () => {
    expect(shouldRemind(null, 1_000_000)).toBe(true);
  });

  it("stays hidden until the remind window has passed", () => {
    const now = 100 * DAY;
    const dismissed = now - (REMIND_AFTER_DAYS - 1) * DAY;
    expect(shouldRemind(dismissed, now)).toBe(false);
  });

  it("shows again once the remind window has passed", () => {
    const now = 100 * DAY;
    const dismissed = now - (REMIND_AFTER_DAYS + 1) * DAY;
    expect(shouldRemind(dismissed, now)).toBe(true);
  });
});

describe("dismissal storage", () => {
  beforeEach(() => localStorage.clear());

  it("round-trips the dismissal timestamp", () => {
    expect(readDismissedAt()).toBe(null);
    recordDismissed(123456);
    expect(readDismissedAt()).toBe(123456);
  });

  it("treats a corrupt stored value as never dismissed", () => {
    localStorage.setItem("moneo.installPrompt.dismissedAt", "not-a-number");
    expect(readDismissedAt()).toBe(null);
  });
});
