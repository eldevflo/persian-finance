import { useState, useEffect, useCallback } from "react";
import { listRecurring, listDueRecurring } from "../../api/recurringExpenses";
import type { RecurringExpenseOut, DueRecurringOut } from "../../api/types";

interface UseRecurringResult {
  templates: RecurringExpenseOut[];
  due: DueRecurringOut[];
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/**
 * Loads the caller's recurring templates and the subset that is currently due.
 * Reloads automatically after a transaction is created (a confirm logs one) or
 * when a template changes, so the "Due now" list stays in sync.
 */
export function useRecurring(): UseRecurringResult {
  const [templates, setTemplates] = useState<RecurringExpenseOut[]>([]);
  const [due, setDue] = useState<DueRecurringOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([listRecurring(), listDueRecurring()])
      .then(([t, d]) => {
        if (cancelled) return;
        setTemplates(t);
        setDue(d);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "خطا در بارگذاری");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tick]);

  useEffect(() => {
    window.addEventListener("transaction-created", reload);
    window.addEventListener("recurring-changed", reload);
    return () => {
      window.removeEventListener("transaction-created", reload);
      window.removeEventListener("recurring-changed", reload);
    };
  }, [reload]);

  return { templates, due, loading, error, reload };
}
