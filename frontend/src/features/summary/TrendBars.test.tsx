import { describe, it, expect } from "vitest";
import { bucketByJalaliMonth } from "./bucketByJalaliMonth";

describe("TrendBars", () => {
  it("buckets_by_day_into_jalali_months", () => {
    // 2026-12-01 and 2026-12-20 are both in the same Jalali month (آذر ۱۴۰۵)
    const byDay = [
      { day: "2026-12-01", income: 1000, expense: 500 },
      { day: "2026-12-20", income: 2000, expense: 300 },
    ];

    const result = bucketByJalaliMonth(byDay);

    // Both days should collapse into ONE bucket
    expect(result.length).toBe(1);

    // The combined income should be 3000, expense 800
    expect(result[0].income).toBe(3000);
    expect(result[0].expense).toBe(800);

    // The label should contain "آذر" or "دی" (Jalali month name)
    // 2026-12-01 in Jalali: 1405/09/10 (Azar), 2026-12-20: 1405/09/29 (Azar)
    // Both should be in Azar (month 9 = آذر)
    expect(result[0].label).toContain("آذر");
  });

  it("splits_different_jalali_months_into_separate_buckets", () => {
    // 2026-11-01 is Aban (month 8), 2026-12-01 is Azar (month 9)
    const byDay = [
      { day: "2026-11-01", income: 1000, expense: 500 },
      { day: "2026-12-01", income: 2000, expense: 300 },
    ];

    const result = bucketByJalaliMonth(byDay);

    // Different months → 2 buckets
    expect(result.length).toBe(2);
  });
});
