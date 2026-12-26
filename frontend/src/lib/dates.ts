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
 * Uses jalaali-js directly (a direct dependency in package.json).
 * dayjs-jalali v0.0.1 had a runtime bug (padStart called on utils object)
 * and has been removed; jalaali-js is now a direct, first-class dependency.
 */

import {
  toJalaali as jalaaliConvert,
  toGregorian,
  jalaaliMonthLength,
} from "jalaali-js";

export const JALALI_MONTH_NAMES: readonly string[] = [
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

/** Jalali weekday names, Saturday-first (index 0) to Friday (index 6). */
export const JALALI_WEEKDAYS_SHORT: readonly string[] = [
  "ش",
  "ی",
  "د",
  "س",
  "چ",
  "پ",
  "ج",
];

export const JALALI_WEEKDAYS_LONG: readonly string[] = [
  "شنبه",
  "یک‌شنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنج‌شنبه",
  "جمعه",
];

/** Today's date as an ISO string "YYYY-MM-DD" in the local timezone. */
export function todayISO(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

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
  const { jy, jm, jd } = jalaaliConvert(year, month, day);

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
  const { jy, jm } = jalaaliConvert(year, month, day);
  return `${jy}-${jm}`;
}

/**
 * Convert a Gregorian ISO date (YYYY-MM-DD) to its Jalali parts.
 */
export function toJalaliParts(iso: string): {
  jy: number;
  jm: number;
  jd: number;
} {
  const { year, month, day } = parseISO(iso);
  return jalaaliConvert(year, month, day);
}

/**
 * Convert Jalali year/month/day to a Gregorian ISO date string "YYYY-MM-DD".
 */
export function jalaliToISO(jy: number, jm: number, jd: number): string {
  const { gy, gm, gd } = toGregorian(jy, jm, jd);
  return `${gy}-${String(gm).padStart(2, "0")}-${String(gd).padStart(2, "0")}`;
}

/**
 * Number of days in a Jalali month, accounting for leap years (Esfand 29/30).
 */
export function jalaliMonthLength(jy: number, jm: number): number {
  return jalaaliMonthLength(jy, jm);
}

/**
 * Weekday index of a Gregorian ISO date, Saturday=0 … Friday=6 (grid order).
 * A Date is built from the local y/m/d components purely to read the weekday;
 * the ISO string is never parsed as a UTC instant, so no timezone shift occurs.
 */
export function jalaliWeekdayIndex(iso: string): number {
  const { year, month, day } = parseISO(iso);
  const dow = new Date(year, month - 1, day).getDay(); // Sunday=0 … Saturday=6
  return (dow + 1) % 7; // Saturday=0 … Friday=6
}

/**
 * Human-readable long Jalali date, e.g. "چهارشنبه، ۱ فروردین ۱۴۰۳".
 * Omit the weekday with { weekday: false } → "۱ فروردین ۱۴۰۳".
 */
export function formatJalaliLong(
  iso: string,
  opts: { weekday?: boolean } = {},
): string {
  const { weekday = true } = opts;
  const { jy, jm, jd } = toJalaliParts(iso);
  const monthName = JALALI_MONTH_NAMES[jm - 1] ?? String(jm);
  const body = `${toPersianDigits(String(jd))} ${monthName} ${toPersianDigits(String(jy))}`;
  if (!weekday) return body;
  return `${JALALI_WEEKDAYS_LONG[jalaliWeekdayIndex(iso)]}، ${body}`;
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
