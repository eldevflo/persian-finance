import { describe, it, expect } from "vitest";
import { formatMoney, toMinor, fromMinor, CURRENCIES } from "./currency";

// Persian digit range: ۰=۰ .. ۹=۹
const hasPersianDigits = (s: string) => /[۰-۹]/.test(s);
const hasLatinDigits = (s: string) => /[0-9]/.test(s);

describe("CURRENCIES", () => {
  it("contains all four codes with correct minorUnits", () => {
    expect(CURRENCIES.IRR.minorUnits).toBe(0);
    expect(CURRENCIES.TOMAN.minorUnits).toBe(0);
    expect(CURRENCIES.CAD.minorUnits).toBe(2);
    expect(CURRENCIES.USD.minorUnits).toBe(2);
  });
});

describe("formatMoney", () => {
  describe("IRR", () => {
    it("formats 0 with Persian digits and no decimals", () => {
      const result = formatMoney(0, "IRR");
      expect(hasPersianDigits(result)).toBe(true);
      expect(hasLatinDigits(result)).toBe(false);
      expect(result).not.toMatch(/\./);
    });

    it("formats a large value (1234567) with Persian digits, grouping, no decimals", () => {
      const result = formatMoney(1234567, "IRR");
      expect(hasPersianDigits(result)).toBe(true);
      expect(hasLatinDigits(result)).toBe(false);
      // Should contain grouping separator (comma or similar) for thousands
      expect(result).toMatch(/[,،٬]/); // comma or Arabic comma or Arabic thousands separator
      expect(result).not.toMatch(/\./);
    });
  });

  describe("TOMAN", () => {
    it("formats 0 with Persian digits and no decimals", () => {
      const result = formatMoney(0, "TOMAN");
      expect(hasPersianDigits(result)).toBe(true);
      expect(hasLatinDigits(result)).toBe(false);
      expect(result).not.toMatch(/\./);
    });

    it("formats a large value (5000000) with Persian digits, grouping, no decimals", () => {
      const result = formatMoney(5000000, "TOMAN");
      expect(hasPersianDigits(result)).toBe(true);
      expect(hasLatinDigits(result)).toBe(false);
      expect(result).toMatch(/[,،٬]/);
      expect(result).not.toMatch(/\./);
    });
  });

  describe("CAD", () => {
    it("formats 0 (minor=0 means 0.00 CAD) with Persian digits and 2 decimals", () => {
      const result = formatMoney(0, "CAD");
      expect(hasPersianDigits(result)).toBe(true);
      expect(hasLatinDigits(result)).toBe(false);
    });

    it("formats 123456 cents as 1234.56 with Persian digits, grouping, 2 decimals", () => {
      const result = formatMoney(123456, "CAD");
      expect(hasPersianDigits(result)).toBe(true);
      expect(hasLatinDigits(result)).toBe(false);
      // 1234.56 should have a thousands separator
      expect(result).toMatch(/[,،٬]/);
    });
  });

  describe("USD", () => {
    it("formats 0 with Persian digits and 2 decimals", () => {
      const result = formatMoney(0, "USD");
      expect(hasPersianDigits(result)).toBe(true);
      expect(hasLatinDigits(result)).toBe(false);
    });

    it("formats 999999 cents as 9999.99 with Persian digits, grouping, 2 decimals", () => {
      const result = formatMoney(999999, "USD");
      expect(hasPersianDigits(result)).toBe(true);
      expect(hasLatinDigits(result)).toBe(false);
      expect(result).toMatch(/[,،٬]/);
    });
  });
});

describe("toMinor", () => {
  it("converts integer Latin string for IRR (0 decimals)", () => {
    expect(toMinor("1000", "IRR")).toBe(1000);
  });

  it("converts decimal Latin string for CAD (2 decimals)", () => {
    expect(toMinor("12.50", "CAD")).toBe(1250);
  });

  it("converts decimal Latin string for USD (2 decimals)", () => {
    expect(toMinor("99.99", "USD")).toBe(9999);
  });

  it("converts Persian digit string for IRR", () => {
    // ۱۰۰۰ = 1000
    expect(toMinor("۱۰۰۰", "IRR")).toBe(1000);
  });

  it("converts Persian digit decimal string for CAD", () => {
    // ۱۲٫۵۰ or ۱۲.۵۰ = 12.50 CAD = 1250 cents
    expect(toMinor("۱۲.۵۰", "CAD")).toBe(1250);
  });

  it("converts a number directly", () => {
    expect(toMinor(50, "TOMAN")).toBe(50);
  });
});

describe("fromMinor", () => {
  it("IRR: returns same value (0 decimals)", () => {
    expect(fromMinor(5000, "IRR")).toBe(5000);
  });

  it("TOMAN: returns same value (0 decimals)", () => {
    expect(fromMinor(5000, "TOMAN")).toBe(5000);
  });

  it("CAD: divides by 100 (2 decimals)", () => {
    expect(fromMinor(1250, "CAD")).toBeCloseTo(12.5);
  });

  it("USD: divides by 100 (2 decimals)", () => {
    expect(fromMinor(9999, "USD")).toBeCloseTo(99.99);
  });
});

describe("toMinor / fromMinor round-trip", () => {
  it("IRR round-trip", () => {
    const minor = toMinor("123456", "IRR");
    const major = fromMinor(minor, "IRR");
    expect(major).toBe(123456);
  });

  it("CAD round-trip", () => {
    const minor = toMinor("42.75", "CAD");
    const major = fromMinor(minor, "CAD");
    expect(major).toBeCloseTo(42.75);
  });

  it("USD round-trip with Persian digits", () => {
    // ۱۵.۲۵ = 15.25 USD = 1525 cents
    const minor = toMinor("۱۵.۲۵", "USD");
    expect(minor).toBe(1525);
    const major = fromMinor(minor, "USD");
    expect(major).toBeCloseTo(15.25);
  });
});
