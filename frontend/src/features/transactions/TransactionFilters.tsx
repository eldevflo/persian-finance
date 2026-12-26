/**
 * TransactionFilters — controls for filtering transactions by category and date range.
 * Calls onFilterChange whenever any control value changes.
 */
import { useTranslation } from "react-i18next";
import type { CategoryOut, ListTransactionsQuery } from "../../api/types";
import DatePicker from "../../components/DatePicker";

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

  function handleFromChange(iso: string | null) {
    const updated: ListTransactionsQuery = { ...filters };
    if (iso === null) {
      delete updated.from;
    } else {
      updated.from = iso;
    }
    onFilterChange(updated);
  }

  function handleToChange(iso: string | null) {
    const updated: ListTransactionsQuery = { ...filters };
    if (iso === null) {
      delete updated.to;
    } else {
      updated.to = iso;
    }
    onFilterChange(updated);
  }

  return (
    <div
      className="glass flex flex-wrap gap-3 items-center rounded-3xl px-4 py-3"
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
          className="bg-background/60 border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent"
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
        <span className="text-xs font-medium text-muted">
          {t("transactions.filter_from")}
        </span>
        <DatePicker
          value={filters.from ?? null}
          onChange={handleFromChange}
          max={filters.to}
          data-testid="filter-from"
        />
      </div>

      {/* Date to */}
      <div className="flex flex-col gap-1 flex-1 min-w-[140px]">
        <span className="text-xs font-medium text-muted">
          {t("transactions.filter_to")}
        </span>
        <DatePicker
          value={filters.to ?? null}
          onChange={handleToChange}
          min={filters.from}
          data-testid="filter-to"
        />
      </div>
    </div>
  );
}
