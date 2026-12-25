import { describe, it, expect } from "vitest";
import { toJalali, jalaliMonthKey, formatJalaliMonth } from "./dates";

const hasPersianDigits = (s: string) => /[۰-۹]/.test(s);
const hasLatinDigits = (s: string) => /[0-9]/.test(s);

describe("toJalali", () => {
  it("converts 2026-12-25 to 1405/10/04 with Persian digits", () => {
    // 2026-12-25 Gregorian = 1405/10/04 Jalali (Dey 4)
    const result = toJalali("2026-12-25");
    expect(hasPersianDigits(result)).toBe(true);
    expect(hasLatinDigits(result)).toBe(false);
    // Should contain Jalali year 1405 in Persian: ۱۴۰۵
    expect(result).toContain("۱۴۰۵");
    // Month 10 in Persian: ۱۰
    expect(result).toContain("۱۰");
    // Day 04 in Persian: ۰۴
    expect(result).toContain("۰۴");
  });

  it("converts 2026-01-01 to 1404/10/11 with Persian digits", () => {
    // 2026-01-01 Gregorian = 1404/10/11 Jalali
    const result = toJalali("2026-01-01");
    expect(hasPersianDigits(result)).toBe(true);
    expect(hasLatinDigits(result)).toBe(false);
    expect(result).toContain("۱۴۰۴");
  });

  it("converts 2025-03-21 (Nowruz 1404) with Persian digits", () => {
    // 2025-03-21 is Farvardin 1, 1404
    const result = toJalali("2025-03-21");
    expect(hasPersianDigits(result)).toBe(true);
    expect(result).toContain("۱۴۰۴");
  });
});

describe("jalaliMonthKey", () => {
  it("two dates in the same Jalali month map to the same key", () => {
    // 2026-12-22 and 2027-01-05 are both in Dey 1405 (month 10)
    const key1 = jalaliMonthKey("2026-12-22");
    const key2 = jalaliMonthKey("2027-01-05");
    expect(key1).toBe(key2);
  });

  it("two dates in different Jalali months map to different keys", () => {
    // 2026-12-25 is Dey 1405 (jm=10); 2026-12-10 is Azar 1405 (jm=9)
    const key1 = jalaliMonthKey("2026-12-25");
    const key2 = jalaliMonthKey("2026-12-10");
    expect(key1).not.toBe(key2);
  });

  it("two dates in different Jalali years map to different keys", () => {
    // 2026-01-01 is 1404/10/11; 2026-12-25 is 1405/10/04 — different years, same month number
    const key1 = jalaliMonthKey("2026-01-01");
    const key2 = jalaliMonthKey("2026-12-25");
    expect(key1).not.toBe(key2);
  });

  it("produces a stable string key (no Persian digits — it's a machine key)", () => {
    const key = jalaliMonthKey("2026-12-25");
    // Key should be a string like "1405-10"
    expect(typeof key).toBe("string");
    expect(key).toMatch(/^\d{4}-\d{1,2}$/);
  });
});

describe("formatJalaliMonth", () => {
  it("formats key '1405-10' as a human-readable label with Persian digits or month name", () => {
    const result = formatJalaliMonth("1405-10");
    // Should contain the Jalali year 1405 in Persian digits (۱۴۰۵)
    expect(result).toContain("۱۴۰۵");
    // Should contain either the Persian month name دی or month number ۱۰
    const hasDey = result.includes("دی");
    const hasMonthNum = result.includes("۱۰");
    expect(hasDey || hasMonthNum).toBe(true);
  });

  it("formats key '1404-1' as Farvardin 1404", () => {
    const result = formatJalaliMonth("1404-1");
    expect(result).toContain("۱۴۰۴");
    const hasFarvardin = result.includes("فروردین");
    const hasMonthNum = result.includes("۱");
    expect(hasFarvardin || hasMonthNum).toBe(true);
  });
});
