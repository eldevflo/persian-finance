import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  TrendingDown,
  TrendingUp,
  Banknote,
  CalendarDays,
  FileText,
  Tag,
  Loader2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../auth/useAuth";
import { useCategories } from "../categories/useCategories";
import { createTransaction, updateTransaction } from "../../api/transactions";
import { confirmRecurring } from "../../api/recurringExpenses";
import { toMinor, fromMinor, CURRENCIES } from "../../lib/currency";
import { useAmountInput } from "../../lib/amountInput";
import { todayISO } from "../../lib/dates";
import type { CategoryKind, TransactionOut, DueRecurringOut } from "../../api/types";
import CategoryPicker from "./CategoryPicker";
import DatePicker from "../../components/DatePicker";
import { getMotionPreset, prefersReducedMotion } from "../../motion/presets";
import { useSound } from "../../sound/useSound";
import mascotExpense from "../../assets/mascot/moneo-overspent-cutout.png";
import mascotIncome from "../../assets/mascot/moneo-goal-reached-cutout.png";

interface AddTransactionSheetProps {
  open: boolean;
  onClose: () => void;
  /** When provided, the sheet opens in edit mode and pre-fills the form. */
  transaction?: TransactionOut | null;
  /**
   * When provided, the sheet confirms a due recurring cycle: it pre-fills from
   * the template (amount editable) and saves via the confirm endpoint, which
   * also advances the template's next-due pointer.
   */
  recurring?: DueRecurringOut | null;
  /**
   * Called after a successful create, update OR confirm. The saved transaction
   * is passed. (Reusing onCreated for all modes keeps the caller simple.)
   */
  onCreated?: (txn: TransactionOut) => void;
}

export default function AddTransactionSheet({
  open,
  onClose,
  transaction,
  recurring,
  onCreated,
}: AddTransactionSheetProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { categories, loading: catsLoading } = useCategories();
  const { play } = useSound();
  const reduced = prefersReducedMotion();
  const sheetPreset = getMotionPreset("sheetPresent", reduced);

  const isEditMode = Boolean(transaction);
  const isConfirmMode = Boolean(recurring);

  // We use user?.currency (a primitive) instead of the user object so that
  // effects/hooks do not re-trigger on every render due to object identity.
  const currency = user?.currency;

  const [kind, setKind] = useState<CategoryKind>("expense");
  const amount = useAmountInput(CURRENCIES[currency ?? "IRR"].minorUnits);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [dateISO, setDateISO] = useState(todayISO());
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // (Re-)initialize form whenever the sheet opens or the edit target changes.
  useEffect(() => {
    if (!open) return;

    if (recurring && currency) {
      // Confirm mode — pre-fill from the due template (amount stays editable).
      setKind(recurring.type);
      amount.setLatin(String(fromMinor(recurring.amount, currency)));
      setCategoryId(recurring.category_id ?? null);
      setDateISO(recurring.due_on);
      setNote(recurring.name);
    } else if (transaction && currency) {
      setKind(transaction.type);
      amount.setLatin(String(fromMinor(transaction.amount, currency)));
      setCategoryId(transaction.category_id ?? null);
      setDateISO(transaction.occurred_on);
      setNote(transaction.note ?? "");
    } else {
      // Create mode — reset to defaults
      setKind("expense");
      amount.setLatin("");
      setCategoryId(null);
      setDateISO(todayISO());
      setNote("");
    }
    setErrorMsg(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, transaction?.id, recurring?.id, currency]);

  const parsedAmount = parseFloat(amount.latin);
  const isValidAmount =
    amount.latin !== "" && !isNaN(parsedAmount) && parsedAmount > 0;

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
      const minorAmount = toMinor(amount.latin, user.currency);
      const body = {
        type: kind,
        amount: minorAmount,
        occurred_on: dateISO,
        ...(categoryId ? { category_id: categoryId } : { category_id: null }),
        ...(note.trim() ? { note: note.trim() } : { note: undefined }),
      };

      let txn: TransactionOut;
      if (isConfirmMode && recurring) {
        txn = await confirmRecurring(recurring.id, {
          amount: minorAmount,
          category_id: categoryId ?? null,
          occurred_on: dateISO,
          ...(note.trim() ? { note: note.trim() } : {}),
        });
      } else if (isEditMode && transaction) {
        txn = await updateTransaction(transaction.id, body);
      } else {
        txn = await createTransaction(body);
      }
      play("success");
      onCreated?.(txn);
      handleClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : t("addTransaction.error_generic"),
      );
    } finally {
      setSaving(false);
    }
  }

  function handleClose() {
    // Reset form state on close
    amount.setLatin("");
    setKind("expense");
    setCategoryId(null);
    setDateISO(todayISO());
    setNote("");
    setErrorMsg(null);
    onClose();
  }

  const title = isConfirmMode
    ? t("addTransaction.confirm_title")
    : isEditMode
      ? t("addTransaction.edit_title")
      : t("addTransaction.title");
  const saveLabel = isConfirmMode
    ? t("addTransaction.confirm_save")
    : isEditMode
      ? t("addTransaction.save_edit")
      : t("addTransaction.save");
  const savingLabel = isConfirmMode
    ? t("addTransaction.confirm_saving")
    : isEditMode
      ? t("addTransaction.saving_edit")
      : t("addTransaction.saving");

  return createPortal(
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

          {/* Sheet — overflow: visible so the mascot can peek above the top edge */}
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
            className="fixed bottom-0 inset-x-0 z-50 bg-card rounded-t-3xl shadow-lg"
          >
            {/* Mascot — stands on the sheet's top edge, peeking above it */}
            <div
              className="absolute inset-x-0 top-[8%] z-10 flex justify-center pointer-events-none"
              style={{ transform: "translateY(calc(-100% + 14px))" }}
              aria-hidden="true"
            >
              {/* Idle float + spring entrance wrapper */}
              <motion.div
                initial={reduced ? false : { opacity: 0, scale: 0.8 }}
                animate={
                  reduced
                    ? { opacity: 1 }
                    : { opacity: 1, scale: 1, y: [0, -6, 0] }
                }
                transition={
                  reduced
                    ? { duration: 0 }
                    : {
                        opacity: { duration: 0.35, ease: "easeOut" },
                        scale: { type: "spring", stiffness: 260, damping: 18 },
                        y: {
                          duration: 3.2,
                          repeat: Infinity,
                          ease: "easeInOut",
                        },
                      }
                }
                className="drop-shadow-[0_14px_18px_rgba(20,8,60,0.35)]"
              >
                <AnimatePresence mode="wait">
                  <motion.img
                    key={kind}
                    src={kind === "expense" ? mascotExpense : mascotIncome}
                    alt={kind === "expense" ? "داینو نگران" : "داینو خوشحال"}
                    data-testid="mascot-img"
                    className="h-36 w-auto object-contain"
                    initial={{ opacity: 0, scale: 0.8, rotate: -5 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.8, rotate: 5 }}
                    transition={{ duration: reduced ? 0 : 0.22, ease: "easeOut" }}
                  />
                </AnimatePresence>
              </motion.div>
            </div>

            {/* Inner scroll wrapper — owns the height constraint */}
            <div className="max-h-[90vh] overflow-y-auto">
              {/* Handle bar */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 rounded-full bg-muted/40" />
              </div>

              <div className="px-5 pb-10 pt-2 flex flex-col gap-5">
                {/* Title row */}
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-foreground">{title}</h2>
                  {/* 44×44px touch target */}
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label={t("addTransaction.close")}
                    className="w-11 h-11 flex items-center justify-center rounded-full bg-muted/20 hover:bg-muted/40 transition"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Income / Expense toggle */}
                <div
                  className="flex rounded-3xl overflow-hidden border border-border bg-background/60"
                  role="group"
                  aria-label={t("addTransaction.kind_label")}
                >
                  <button
                    type="button"
                    data-testid="toggle-expense"
                    onClick={() => handleKindChange("expense")}
                    className={`flex-1 py-3 text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                      kind === "expense"
                        ? "bg-negative text-white"
                        : "text-muted hover:bg-muted/10"
                    }`}
                  >
                    <TrendingDown className="h-4 w-4" />
                    {t("addTransaction.expense")}
                  </button>
                  <button
                    type="button"
                    data-testid="toggle-income"
                    onClick={() => handleKindChange("income")}
                    className={`flex-1 py-3 text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                      kind === "income"
                        ? "bg-positive text-white"
                        : "text-muted hover:bg-muted/10"
                    }`}
                  >
                    <TrendingUp className="h-4 w-4" />
                    {t("addTransaction.income")}
                  </button>
                </div>

                {/* Large amount entry */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="amount-input"
                    className="flex items-center gap-1.5 text-sm font-medium text-muted"
                  >
                    <Banknote className="h-3.5 w-3.5" />
                    {t("addTransaction.amount_label")}
                  </label>
                  <input
                    id="amount-input"
                    data-testid="amount-input"
                    ref={amount.ref}
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    value={amount.display}
                    onChange={amount.onChange}
                    placeholder="0"
                    className="text-3xl font-bold text-foreground bg-card border border-border rounded-3xl px-4 py-3 outline-none focus:ring-2 focus:ring-accent placeholder:text-muted/40 text-center w-full"
                    autoComplete="off"
                  />
                  {user?.currency && (
                    <p className="text-xs text-muted text-center">
                      {CURRENCIES[user.currency].label}
                    </p>
                  )}
                </div>

                {/* Details card: category + date + note grouped visually */}
                <div className="glass rounded-3xl p-4 flex flex-col gap-4">
                  {/* Category picker */}
                  <div className="flex flex-col gap-2">
                    <span className="flex items-center gap-1.5 text-sm font-medium text-muted">
                      <Tag className="h-3.5 w-3.5" />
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
                    <span className="flex items-center gap-1.5 text-sm font-medium text-muted">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {t("addTransaction.date_label")}
                    </span>
                    <DatePicker
                      value={dateISO}
                      onChange={(iso) => setDateISO(iso ?? todayISO())}
                      clearable={false}
                      data-testid="date-input"
                    />
                  </div>

                  {/* Optional note */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="note-input"
                      className="flex items-center gap-1.5 text-sm font-medium text-muted"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      {t("addTransaction.note_label")}
                    </label>
                    <input
                      id="note-input"
                      data-testid="note-input"
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder={t("addTransaction.note_placeholder")}
                      className="bg-card border border-border rounded-3xl px-4 py-2.5 text-foreground outline-none focus:ring-2 focus:ring-accent placeholder:text-muted/40"
                    />
                  </div>
                </div>

                {/* Error message */}
                {errorMsg && (
                  <p className="text-negative text-sm text-center" role="alert">
                    {errorMsg}
                  </p>
                )}

                {/* Save button */}
                <button
                  type="button"
                  data-testid="save-btn"
                  disabled={!isValidAmount || saving}
                  onClick={handleSave}
                  className={`w-full py-3.5 rounded-3xl font-bold text-white text-base transition-all ${
                    isValidAmount && !saving
                      ? "aurora glow hover:opacity-95 active:scale-[0.98]"
                      : "bg-muted/30 cursor-not-allowed"
                  }`}
                >
                  {saving ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {savingLabel}
                    </span>
                  ) : (
                    saveLabel
                  )}
                </button>

                {/* Hint shown below the disabled save button */}
                {!isValidAmount && !saving && (
                  <p className="text-xs text-muted text-center -mt-3">
                    {t("addTransaction.amount_hint")}
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}
