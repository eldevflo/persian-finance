/**
 * Jalali (Shamsi) date formatting utilities for the Persian finance app.
 *
 * Formatting choices:
 * - toJalali uses format YYYY/MM/DD with Persian digits (e.g. ۱۴۰۵/۱۰/۰۴).
 * - jalaliMonthKey returns a stable ASCII key "YYYY-M" (Latin digits, no padding)
 *   suitable for use as an object key or in groupBy operations.
 * - formatJalaliMonth returns a human label: Persian month name + Persian year
 *   (e.g. "دی ۱۴۰۵"). Month names are the standard 12 Jalali month names.
 *
 * Uses jalaali-js directly (bundled as a dependency of dayjs-jalali).
 * dayjs-jalali v0.0.1 has a runtime bug (padStart called on utils object),
 * so we call jalaali-js's toJalaali directly.
 */

// jalaali-js is a dependency of dayjs-jalali and is available in node_modules.
// @ts-ignore — no type declarations for jalaali-js
import jalaali from "jalaali-js";

const JALALI_MONTH_NAMES: readonly string[] = [
  "فروردین",  // 1
  "اردیبهشت", // 2
  "خرداد",    // 3
  "تیر",      // 4
  "مرداد",    // 5
  "شهریور",   // 6
  "مهر",      // 7
  "آبان",     // 8
  "آذر",      // 9
  "دی",       // 10
  "بهمن",     // 11
  "اسفند",    // 12
];

/** Convert a string of Latin digits to Persian digits. */
export function toPersianDigits(input: string): string {
  return input.replace(/[0-9]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 48 + 0x06f0)
  );
}

/**
 * Zero-pad a number to 2 digits and return as Persian digit string.
 */
function pd2(n: number): string {
  return toPersianDigits(String(n).padStart(2, "0"));
}

/**
 * Parse an ISO date string "YYYY-MM-DD" into { year, month, day }.
 */
function parseISO(iso: string): { year: number; month: number; day: number } {
  const [year, month, day] = iso.split("-").map(Number);
  return { year, month, day };
}

/**
 * Convert a Gregorian ISO date (YYYY-MM-DD) to a Jalali date string with Persian digits.
 * Format: ۱۴۰۵/۱۰/۰۴
 */
export function toJalali(iso: string): string {
  const { year, month, day } = parseISO(iso);
  const { jy, jm, jd } = jalaali.toJalaali(year, month, day) as {
    jy: number;
    jm: number;
    jd: number;
  };

  const persianYear = toPersianDigits(String(jy));
  const persianMonth = pd2(jm);
  const persianDay = pd2(jd);

  return `${persianYear}/${persianMonth}/${persianDay}`;
}

/**
 * Return a stable ASCII key for the Jalali year+month of a Gregorian ISO date.
 * Format: "YYYY-M" (e.g. "1405-10").
 * Two dates in the same Jalali month will always produce the same key.
 */
export function jalaliMonthKey(iso: string): string {
  const { year, month, day } = parseISO(iso);
  const { jy, jm } = jalaali.toJalaali(year, month, day) as {
    jy: number;
    jm: number;
  };
  return `${jy}-${jm}`;
}

/**
 * Convert a jalaliMonthKey (e.g. "1405-10") to a human-readable Persian label.
 * Format: "دی ۱۴۰۵" (month name + Persian year).
 */
export function formatJalaliMonth(key: string): string {
  const [yearStr, monthStr] = key.split("-");
  const jy = parseInt(yearStr, 10);
  const jm = parseInt(monthStr, 10);

  const monthName = JALALI_MONTH_NAMES[jm - 1] ?? String(jm);
  const persianYear = toPersianDigits(String(jy));

  return `${monthName} ${persianYear}`;
}
