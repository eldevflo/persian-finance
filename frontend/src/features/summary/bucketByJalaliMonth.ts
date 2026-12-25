import { jalaliMonthKey, formatJalaliMonth } from "../../lib/dates";
import type { SummaryByDay } from "../../api/types";

export interface MonthBucket {
  key: string;        // e.g. "1405-9"
  label: string;      // e.g. "آذر ۱۴۰۵"
  income: number;
  expense: number;
}

/**
 * Group an array of daily summary entries by Jalali month.
 * Days in the same Jalali month are summed together.
 * Returns buckets in the order they were first encountered (chronological).
 */
export function bucketByJalaliMonth(byDay: SummaryByDay[]): MonthBucket[] {
  const orderKeys: string[] = [];
  const map = new Map<string, MonthBucket>();

  for (const entry of byDay) {
    const key = jalaliMonthKey(entry.day);
    if (!map.has(key)) {
      orderKeys.push(key);
      map.set(key, {
        key,
        label: formatJalaliMonth(key),
        income: 0,
        expense: 0,
      });
    }
    const bucket = map.get(key)!;
    bucket.income += entry.income;
    bucket.expense += entry.expense;
  }

  return orderKeys.map((k) => map.get(k)!);
}
