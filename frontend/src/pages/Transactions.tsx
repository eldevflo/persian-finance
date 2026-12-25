/**
 * Transactions page — lists all transactions grouped by Jalali date,
 * with category + date range filters and load-more pagination.
 */
import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { listTransactions } from "../api/transactions";
import { useCategories } from "../features/categories/useCategories";
import TransactionList from "../features/transactions/TransactionList";
import TransactionFilters from "../features/transactions/TransactionFilters";
import AddTransactionSheet from "../features/transactions/AddTransactionSheet";
import type { TransactionOut, ListTransactionsQuery } from "../api/types";

const PAGE_SIZE = 20;

export default function Transactions() {
  const { t } = useTranslation();
  const { categories } = useCategories();

  const [filters, setFilters] = useState<ListTransactionsQuery>({});
  const [items, setItems] = useState<TransactionOut[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sheet state for add / edit
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editTxn, setEditTxn] = useState<TransactionOut | null>(null);

  const fetchPage = useCallback(
    async (query: ListTransactionsQuery, pageOffset: number, replace: boolean) => {
      setLoading(true);
      setError(null);
      try {
        const result = await listTransactions({
          ...query,
          limit: PAGE_SIZE,
          offset: pageOffset,
        });
        setItems((prev) =>
          replace ? result.items : [...prev, ...result.items]
        );
        setTotal(result.total);
        setOffset(pageOffset + result.items.length);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "خطا در بارگذاری تراکنش‌ها"
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Initial load + refetch when filters change
  useEffect(() => {
    setOffset(0);
    fetchPage(filters, 0, true);
  }, [filters, fetchPage]);

  function handleFilterChange(updated: ListTransactionsQuery) {
    setFilters(updated);
  }

  function handleLoadMore() {
    fetchPage(filters, offset, false);
  }

  function handleDeleted() {
    // Refetch from start preserving filters
    setOffset(0);
    fetchPage(filters, 0, true);
  }

  function handleEdit(txn: TransactionOut) {
    setEditTxn(txn);
    setSheetOpen(true);
  }

  function handleAddNew() {
    setEditTxn(null);
    setSheetOpen(true);
  }

  function handleSheetClose() {
    setSheetOpen(false);
    setEditTxn(null);
  }

  function handleCreated() {
    handleSheetClose();
    setOffset(0);
    fetchPage(filters, 0, true);
  }

  const hasMore = items.length < total;

  return (
    <div className="flex flex-col min-h-screen bg-background" dir="rtl" lang="fa">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-6 pb-4">
        <h1 className="text-2xl font-bold text-foreground">
          {t("transactions.title")}
        </h1>
        <button
          type="button"
          onClick={handleAddNew}
          aria-label={t("transactions.add")}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-accent text-white shadow-md hover:opacity-90 transition text-xl"
        >
          +
        </button>
      </div>

      {/* Filters */}
      <div className="px-4 pb-3">
        <TransactionFilters
          categories={categories}
          filters={filters}
          onFilterChange={handleFilterChange}
        />
      </div>

      {/* Content */}
      <div className="flex-1 px-4 pb-24">
        {loading && items.length === 0 ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center py-16 gap-3">
            <span className="text-3xl">⚠️</span>
            <p className="text-negative text-sm text-center">{error}</p>
            <button
              type="button"
              onClick={() => fetchPage(filters, 0, true)}
              className="text-sm text-accent underline"
            >
              تلاش مجدد
            </button>
          </div>
        ) : (
          <>
            <TransactionList
              items={items}
              categories={categories}
              onEdit={handleEdit}
              onDeleted={handleDeleted}
            />

            {/* Load more */}
            {hasMore && (
              <div className="flex justify-center mt-6">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loading}
                  className="px-6 py-2.5 rounded-2xl bg-card text-foreground text-sm font-semibold shadow-sm border border-muted/20 hover:bg-muted/10 transition disabled:opacity-50"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-accent/30 border-t-accent rounded-full animate-spin inline-block" />
                      {t("transactions.loading")}
                    </span>
                  ) : (
                    t("transactions.load_more")
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add/Edit Sheet */}
      <AddTransactionSheet
        open={sheetOpen}
        onClose={handleSheetClose}
        onCreated={handleCreated}
      />

      {/* Edit notice — AddTransactionSheet currently only supports create;
          edit mode (pre-filling) is noted as a future enhancement */}
      {editTxn && sheetOpen && (
        <div className="sr-only" aria-live="polite">
          {/* EditTxn id: {editTxn.id} — sheet opened in create mode; edit pre-fill is a future enhancement */}
        </div>
      )}
    </div>
  );
}
