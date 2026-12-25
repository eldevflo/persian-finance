import { apiClient } from "./client";
import type { SummaryOut } from "./types";

/** Get the financial summary for a date range. */
export function getSummary(from: string, to: string): Promise<SummaryOut> {
  return apiClient<SummaryOut>(
    `/summary?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`
  );
}
