/**
 * Pure helper: group an array of transactions by their Jalali (Shamsi) date.
 * Returns an array of { key, label, items } groups, ordered by date descending
 * (most recent first).
 */

import { toJalali } from "../../lib/dates";
import type { TransactionOut } from "../../api/types";

export interface TransactionGroup {
  /** Stable ISO date key (YYYY-MM-DD) used for keying React elements. */
  key: string;
  /** Human-readable Jalali date label (Persian digits), e.g. ۱۴۰۵/۱۰/۰۴ */
  label: string;
  items: TransactionOut[];
}

/**
 * Group transactions by their `occurred_on` date, converted to Jalali.
 * Items within each group preserve their original order.
 * Groups are ordered by date descending (most recent first).
 */
export function groupByJalaliDate(items: TransactionOut[]): TransactionGroup[] {
  const map = new Map<string, TransactionOut[]>();

  for (const txn of items) {
    const key = txn.occurred_on; // YYYY-MM-DD gregorian — unique per calendar day
    if (!map.has(key)) {
      map.set(key, []);
    }
    map.get(key)!.push(txn);
  }

  // Sort descending by date key
  const sortedKeys = Array.from(map.keys()).sort((a, b) => b.localeCompare(a));

  return sortedKeys.map((key) => ({
    key,
    label: toJalali(key),
    items: map.get(key)!,
  }));
}
