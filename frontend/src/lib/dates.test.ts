import { describe, it, expect } from "vitest";
import {
  toJalali,
  jalaliMonthKey,
  formatJalaliMonth,
  JALALI_MONTH_NAMES,
  JALALI_WEEKDAYS_SHORT,
  JALALI_WEEKDAYS_LONG,
  todayISO,
  toJalaliParts,
  jalaliToISO,
  jalaliMonthLength,
  jalaliWeekdayIndex,
  formatJalaliLong,
} from "./dates";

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

describe("Jalali name arrays", () => {
  it("has 12 month names starting with فروردین", () => {
    expect(JALALI_MONTH_NAMES).toHaveLength(12);
    expect(JALALI_MONTH_NAMES[0]).toBe("فروردین");
    expect(JALALI_MONTH_NAMES[11]).toBe("اسفند");
  });

  it("has 7 weekday names (short and long) with Saturday first, Friday last", () => {
    expect(JALALI_WEEKDAYS_SHORT).toHaveLength(7);
    expect(JALALI_WEEKDAYS_LONG).toHaveLength(7);
    expect(JALALI_WEEKDAYS_LONG[0]).toBe("شنبه"); // Saturday
    expect(JALALI_WEEKDAYS_LONG[6]).toBe("جمعه"); // Friday
  });
});

describe("todayISO", () => {
  it("returns today's date as YYYY-MM-DD", () => {
    const now = new Date();
    const expected = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    expect(todayISO()).toBe(expected);
  });
});

describe("toJalaliParts / jalaliToISO", () => {
  it("round-trips Farvardin 1, 1403 ↔ 2024-03-20", () => {
    expect(toJalaliParts("2024-03-20")).toEqual({ jy: 1403, jm: 1, jd: 1 });
    expect(jalaliToISO(1403, 1, 1)).toBe("2024-03-20");
  });
});

describe("jalaliMonthLength", () => {
  it("returns 30 for leap-year Esfand (1403) and 29 for non-leap (1404)", () => {
    expect(jalaliMonthLength(1403, 12)).toBe(30);
    expect(jalaliMonthLength(1404, 12)).toBe(29);
    expect(jalaliMonthLength(1403, 1)).toBe(31);
  });
});

describe("jalaliWeekdayIndex", () => {
  it("is Saturday=0 .. Friday=6 (2024-03-20 is a Wednesday → 4)", () => {
    expect(jalaliWeekdayIndex("2024-03-20")).toBe(4);
  });
});

describe("formatJalaliLong", () => {
  it("formats without weekday", () => {
    expect(formatJalaliLong("2024-03-20", { weekday: false })).toBe(
      "۱ فروردین ۱۴۰۳",
    );
  });

  it("formats with weekday", () => {
    expect(formatJalaliLong("2024-03-20", { weekday: true })).toBe(
      "چهارشنبه، ۱ فروردین ۱۴۰۳",
    );
  });
});
