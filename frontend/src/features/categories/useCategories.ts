import { useState, useEffect, useCallback } from "react";
import { listCategories } from "../../api/categories";
import type { CategoryOut } from "../../api/types";

interface UseCategoriesResult {
  categories: CategoryOut[];
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useCategories(): UseCategoriesResult {
  const [categories, setCategories] = useState<CategoryOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    listCategories()
      .then((data) => {
        if (!cancelled) {
          setCategories(data);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "خطا در بارگذاری دسته‌بندی‌ها");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [tick]);

  const reload = useCallback(() => {
    setTick((t) => t + 1);
  }, []);

  return { categories, loading, error, reload };
}
