import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../auth/useAuth";
import { useCategories } from "../categories/useCategories";
import { createTransaction, updateTransaction } from "../../api/transactions";
import { toMinor, fromMinor } from "../../lib/currency";
import { toJalali } from "../../lib/dates";
import type { CategoryKind, TransactionOut } from "../../api/types";
import CategoryPicker from "./CategoryPicker";
import { getMotionPreset, prefersReducedMotion } from "../../motion/presets";
import { useSound } from "../../sound/useSound";

interface AddTransactionSheetProps {
  open: boolean;
  onClose: () => void;
  /** When provided, the sheet opens in edit mode and pre-fills the form. */
  transaction?: TransactionOut | null;
  /**
   * Called after a successful create OR update. The saved transaction is passed.
   * (Reusing onCreated for both modes keeps the caller simple.)
   */
  onCreated?: (txn: TransactionOut) => void;
}

/** Today's date as ISO string YYYY-MM-DD */
function todayISO(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function AddTransactionSheet({
  open,
  onClose,
  transaction,
  onCreated,
}: AddTransactionSheetProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { categories, loading: catsLoading } = useCategories();
  const { play } = useSound();
  const reduced = prefersReducedMotion();
  const sheetPreset = getMotionPreset("sheetPresent", reduced);

  const isEditMode = Boolean(transaction);

  const [kind, setKind] = useState<CategoryKind>("expense");
  const [amountStr, setAmountStr] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [dateISO, setDateISO] = useState(todayISO());
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // (Re-)initialize form whenever the sheet opens or the edit target changes.
  // We use user?.currency (a primitive) instead of the user object so that
  // the effect does not re-trigger on every render due to object identity.
  const currency = user?.currency;
  useEffect(() => {
    if (!open) return;

    if (transaction && currency) {
      setKind(transaction.type);
      setAmountStr(String(fromMinor(transaction.amount, currency)));
      setCategoryId(transaction.category_id ?? null);
      setDateISO(transaction.occurred_on);
      setNote(transaction.note ?? "");
    } else {
      // Create mode — reset to defaults
      setKind("expense");
      setAmountStr("");
      setCategoryId(null);
      setDateISO(todayISO());
      setNote("");
    }
    setErrorMsg(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, transaction?.id, currency]);

  // Normalize Persian digits to Latin
  function normalizePersian(s: string): string {
    return s.replace(/[۰-۹]/g, (ch) =>
      String(ch.charCodeAt(0) - "۰".charCodeAt(0))
    );
  }

  const normalizedAmount = normalizePersian(amountStr.trim());
  const parsedAmount = parseFloat(normalizedAmount);
  const isValidAmount =
    normalizedAmount !== "" && !isNaN(parsedAmount) && parsedAmount > 0;

  function handleKindChange(newKind: CategoryKind) {
    setKind(newKind);
    setCategoryId(null); // reset selection when switching type
    play("toggle");
  }

  async function handleSave() {
    if (!isValidAmount) return;
    if (!user) return;

    setErrorMsg(null);
    setSaving(true);
    try {
      const minorAmount = toMinor(normalizedAmount, user.currency);
      const body = {
        type: kind,
        amount: minorAmount,
        occurred_on: dateISO,
        ...(categoryId ? { category_id: categoryId } : { category_id: null }),
        ...(note.trim() ? { note: note.trim() } : { note: undefined }),
      };

      let txn: TransactionOut;
      if (isEditMode && transaction) {
        txn = await updateTransaction(transaction.id, body);
      } else {
        txn = await createTransaction(body);
      }
      play("success");
      onCreated?.(txn);
      handleClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : t("addTransaction.error_generic")
      );
    } finally {
      setSaving(false);
    }
  }

  function handleClose() {
    // Reset form state on close
    setAmountStr("");
    setKind("expense");
    setCategoryId(null);
    setDateISO(todayISO());
    setNote("");
    setErrorMsg(null);
    onClose();
  }

  const title = isEditMode
    ? t("addTransaction.edit_title")
    : t("addTransaction.title");
  const saveLabel = isEditMode
    ? t("addTransaction.save_edit")
    : t("addTransaction.save");
  const savingLabel = isEditMode
    ? t("addTransaction.saving_edit")
    : t("addTransaction.saving");

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={handleClose}
            aria-hidden="true"
          />

          {/* Sheet */}
          <motion.div
            key="sheet"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            dir="rtl"
            lang="fa"
            initial={sheetPreset.initial}
            animate={sheetPreset.animate}
            exit={reduced ? { opacity: 0 } : { y: "100%" }}
            transition={sheetPreset.transition}
            className="fixed bottom-0 inset-x-0 z-50 bg-card rounded-t-3xl shadow-lg max-h-[90vh] overflow-y-auto"
          >
            {/* Handle bar */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full bg-muted/40" />
            </div>

            <div className="px-5 pb-10 pt-2 flex flex-col gap-5">
              {/* Title row */}
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-foreground">
                  {title}
                </h2>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label={t("addTransaction.close")}
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-muted/20 hover:bg-muted/40 transition"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Income / Expense toggle */}
              <div
                className="flex rounded-2xl overflow-hidden border border-muted/20 bg-background"
                role="group"
                aria-label={t("addTransaction.kind_label")}
              >
                <button
                  type="button"
                  data-testid="toggle-expense"
                  onClick={() => handleKindChange("expense")}
                  className={`flex-1 py-2.5 text-sm font-semibold transition-colors ${
                    kind === "expense"
                      ? "bg-red-500 text-white"
                      : "text-muted hover:bg-muted/10"
                  }`}
                >
                  {t("addTransaction.expense")}
                </button>
                <button
                  type="button"
                  data-testid="toggle-income"
                  onClick={() => handleKindChange("income")}
                  className={`flex-1 py-2.5 text-sm font-semibold transition-colors ${
                    kind === "income"
                      ? "bg-green-500 text-white"
                      : "text-muted hover:bg-muted/10"
                  }`}
                >
                  {t("addTransaction.income")}
                </button>
              </div>

              {/* Large amount entry */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="amount-input"
                  className="text-sm font-medium text-muted"
                >
                  {t("addTransaction.amount_label")}
                </label>
                <input
                  id="amount-input"
                  data-testid="amount-input"
                  type="text"
                  inputMode="decimal"
                  dir="ltr"
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  placeholder="0"
                  className="text-3xl font-bold text-foreground bg-background border border-muted/20 rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-accent placeholder:text-muted/40 text-center w-full"
                  autoComplete="off"
                />
              </div>

              {/* Category picker */}
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-muted">
                  {t("addTransaction.category_label")}
                </span>
                {catsLoading ? (
                  <div className="flex justify-center py-4">
                    <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
                  </div>
                ) : (
                  <CategoryPicker
                    categories={categories}
                    kind={kind}
                    selectedId={categoryId}
                    onSelect={setCategoryId}
                  />
                )}
              </div>

              {/* Jalali date field */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="date-input"
                  className="text-sm font-medium text-muted"
                >
                  {t("addTransaction.date_label")}
                </label>
                <div className="relative">
                  <input
                    id="date-input"
                    data-testid="date-input"
                    type="date"
                    value={dateISO}
                    onChange={(e) => setDateISO(e.target.value)}
                    className="w-full bg-background border border-muted/20 rounded-2xl px-4 py-2.5 text-foreground outline-none focus:ring-2 focus:ring-accent"
                  />
                  {/* Display Jalali date as overlay hint */}
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted text-sm pointer-events-none select-none">
                    {toJalali(dateISO)}
                  </span>
                </div>
              </div>

              {/* Optional note */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="note-input"
                  className="text-sm font-medium text-muted"
                >
                  {t("addTransaction.note_label")}
                </label>
                <input
                  id="note-input"
                  data-testid="note-input"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t("addTransaction.note_placeholder")}
                  className="bg-background border border-muted/20 rounded-2xl px-4 py-2.5 text-foreground outline-none focus:ring-2 focus:ring-accent placeholder:text-muted/40"
                />
              </div>

              {/* Error message */}
              {errorMsg && (
                <p className="text-red-500 text-sm text-center" role="alert">
                  {errorMsg}
                </p>
              )}

              {/* Save button */}
              <button
                type="button"
                data-testid="save-btn"
                disabled={!isValidAmount || saving}
                onClick={handleSave}
                className={`w-full py-3.5 rounded-2xl font-bold text-white text-base transition-all shadow-md ${
                  isValidAmount && !saving
                    ? "bg-accent hover:opacity-90 active:scale-98"
                    : "bg-muted/30 cursor-not-allowed"
                }`}
              >
                {saving ? savingLabel : saveLabel}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
