import { useState, useEffect, useCallback } from "react";
import { getSummary } from "../../api/summary";
import type { SummaryOut } from "../../api/types";

interface Range {
  from: string;
  to: string;
}

interface UseSummaryResult {
  summary: SummaryOut | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useSummary(range: Range): UseSummaryResult {
  const [summary, setSummary] = useState<SummaryOut | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getSummary(range.from, range.to)
      .then((data) => {
        if (!cancelled) {
          setSummary(data);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "خطا در بارگذاری خلاصه مالی");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [range.from, range.to, tick]);

  const reload = useCallback(() => {
    setTick((t) => t + 1);
  }, []);

  return { summary, loading, error, reload };
}
