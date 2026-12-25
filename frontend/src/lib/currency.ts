/**
 * Currency formatting utilities for the Persian finance app.
 *
 * Formatting choices:
 * - All numbers rendered with Persian digits (۰–۹) using Intl.NumberFormat('fa-IR').
 * - Thousands grouping is included (e.g. ۱٬۲۳۴٬۵۶۷).
 * - IRR and TOMAN use 0 decimal places; CAD and USD use 2 decimal places.
 * - The currency label is appended after a space (e.g. "۱٬۲۳۴ ریال", "$۱۲.۳۴").
 *   The label for CAD/USD is a short symbol ($ for CAD, $ for USD); for IRR/TOMAN
 *   the Persian name is used so the app remains fully in Farsi.
 */

export type CurrencyCode = "IRR" | "TOMAN" | "CAD" | "USD";

export interface CurrencyInfo {
  minorUnits: number; // decimal places / divisor exponent
  label: string;      // Persian display label (appended to formatted amount)
  symbol?: string;    // optional symbol (same as label for these currencies)
}

export const CURRENCIES: Record<CurrencyCode, CurrencyInfo> = {
  IRR: { minorUnits: 0, label: "ریال" },
  TOMAN: { minorUnits: 0, label: "تومان" },
  CAD: { minorUnits: 2, label: "دلار کانادا", symbol: "CA$" },
  USD: { minorUnits: 2, label: "دلار", symbol: "$" },
};

/** Convert a string of Latin or Persian digits to a plain Latin-digit string. */
function normalizeDigits(input: string): string {
  return input.replace(/[۰-۹]/g, (ch) =>
    String(ch.charCodeAt(0) - "۰".charCodeAt(0))
  );
}

/**
 * Format a minor-unit integer as a Persian-digit string with thousands grouping.
 * The currency label is appended (e.g. "۱٬۲۳۴٬۵۶۷ ریال" or "۱٬۲۳۴٫۵۶ دلار کانادا").
 */
export function formatMoney(minor: number, code: CurrencyCode): string {
  const info = CURRENCIES[code];
  const divisor = Math.pow(10, info.minorUnits);
  const major = minor / divisor;

  const formatted = new Intl.NumberFormat("fa-IR", {
    minimumFractionDigits: info.minorUnits,
    maximumFractionDigits: info.minorUnits,
    useGrouping: true,
  }).format(major);

  return `${formatted} ${info.label}`;
}

/**
 * Parse a major-unit amount (string with Latin or Persian digits, or a number)
 * into an integer minor-unit value.
 *
 * Examples:
 *   toMinor("1000", "IRR") → 1000
 *   toMinor("12.50", "CAD") → 1250
 *   toMinor("۱۲.۵۰", "CAD") → 1250
 */
export function toMinor(input: string | number, code: CurrencyCode): number {
  const info = CURRENCIES[code];
  const divisor = Math.pow(10, info.minorUnits);

  const str =
    typeof input === "number"
      ? String(input)
      : normalizeDigits(input.trim());

  const major = parseFloat(str);
  if (isNaN(major)) {
    throw new Error(`Invalid amount: "${input}"`);
  }

  return Math.round(major * divisor);
}

/**
 * Convert a minor-unit integer to a major-unit number.
 *
 * Examples:
 *   fromMinor(1000, "IRR") → 1000
 *   fromMinor(1250, "CAD") → 12.5
 */
export function fromMinor(minor: number, code: CurrencyCode): number {
  const info = CURRENCIES[code];
  const divisor = Math.pow(10, info.minorUnits);
  return minor / divisor;
}
