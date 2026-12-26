/**
 * TransactionFilters — controls for filtering transactions by category and date range.
 * Calls onFilterChange whenever any control value changes.
 */
import { useTranslation } from "react-i18next";
import type { CategoryOut, ListTransactionsQuery } from "../../api/types";
import DatePicker from "../../components/DatePicker";
import { Combobox } from "../../components/Combobox";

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

  function handleCategoryChange(val: string) {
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
        <Combobox
          id="filter-category"
          data-testid="filter-category"
          value={filters.category_id != null ? String(filters.category_id) : ""}
          onChange={handleCategoryChange}
          strict
          placeholder={t("transactions.all_categories")}
          options={[
            { value: "", label: t("transactions.all_categories") },
            ...categories.map((cat) => ({
              value: String(cat.id),
              label: cat.name,
            })),
          ]}
        />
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
