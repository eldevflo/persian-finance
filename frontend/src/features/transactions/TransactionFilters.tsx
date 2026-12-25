/**
 * TransactionFilters — controls for filtering transactions by category and date range.
 * Calls onFilterChange whenever any control value changes.
 */
import { useTranslation } from "react-i18next";
import type { CategoryOut, ListTransactionsQuery } from "../../api/types";

interface TransactionFiltersProps {
  categories: CategoryOut[];
  filters: ListTransactionsQuery;
  onFilterChange: (updated: ListTransactionsQuery) => void;
}

export default function TransactionFilters({
  categories,
  filters,
  onFilterChange,
}: TransactionFiltersProps) {
  const { t } = useTranslation();

  function handleCategoryChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const val = e.target.value;
    const updated: ListTransactionsQuery = { ...filters };
    if (val === "") {
      delete updated.category_id;
    } else {
      updated.category_id = Number(val);
    }
    onFilterChange(updated);
  }

  function handleFromChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    const updated: ListTransactionsQuery = { ...filters };
    if (val === "") {
      delete updated.from;
    } else {
      updated.from = val;
    }
    onFilterChange(updated);
  }

  function handleToChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    const updated: ListTransactionsQuery = { ...filters };
    if (val === "") {
      delete updated.to;
    } else {
      updated.to = val;
    }
    onFilterChange(updated);
  }

  return (
    <div
      className="flex flex-wrap gap-3 items-center bg-card rounded-2xl px-4 py-3 shadow-sm"
      dir="rtl"
    >
      {/* Category filter */}
      <div className="flex flex-col gap-1 flex-1 min-w-[140px]">
        <label
          htmlFor="filter-category"
          className="text-xs font-medium text-muted"
        >
          {t("transactions.filter_category")}
        </label>
        <select
          id="filter-category"
          data-testid="filter-category"
          value={filters.category_id ?? ""}
          onChange={handleCategoryChange}
          className="bg-background border border-muted/20 rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent"
        >
          <option value="">{t("transactions.all_categories")}</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Date from */}
      <div className="flex flex-col gap-1 flex-1 min-w-[140px]">
        <label
          htmlFor="filter-from"
          className="text-xs font-medium text-muted"
        >
          {t("transactions.filter_from")}
        </label>
        <input
          id="filter-from"
          data-testid="filter-from"
          type="date"
          value={filters.from ?? ""}
          onChange={handleFromChange}
          className="bg-background border border-muted/20 rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent"
        />
      </div>

      {/* Date to */}
      <div className="flex flex-col gap-1 flex-1 min-w-[140px]">
        <label
          htmlFor="filter-to"
          className="text-xs font-medium text-muted"
        >
          {t("transactions.filter_to")}
        </label>
        <input
          id="filter-to"
          data-testid="filter-to"
          type="date"
          value={filters.to ?? ""}
          onChange={handleToChange}
          className="bg-background border border-muted/20 rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent"
        />
      </div>
    </div>
  );
}
