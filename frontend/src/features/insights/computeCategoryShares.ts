import type { SummaryByCategory } from "../../api/types";

export interface CategoryShare extends SummaryByCategory {
  /** Share of total expense as a percentage (0–100). */
  percent: number;
}

/**
 * Given an array of expense-category items (each with an `amount`),
 * compute each item's share percentage of the total.
 *
 * Returns items sorted descending by amount, each extended with `percent`.
 * Returns empty array if input is empty or total is zero.
 */
export function computeCategoryShares(
  by_category: SummaryByCategory[]
): CategoryShare[] {
  if (by_category.length === 0) return [];

  const total = by_category.reduce((sum, c) => sum + c.amount, 0);
  if (total === 0) return by_category.map((c) => ({ ...c, percent: 0 }));

  const withPercent = by_category.map((c) => ({
    ...c,
    percent: (c.amount / total) * 100,
  }));

  // Sort descending by amount
  return withPercent.sort((a, b) => b.amount - a.amount);
}
