import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { useAuth } from "../../auth/useAuth";
import { useCategories } from "../categories/useCategories";
import { useAmountInput } from "../../lib/amountInput";
import { toMinor, fromMinor, CURRENCIES } from "../../lib/currency";
import CategoryPicker from "../transactions/CategoryPicker";
import type {
  CategoryKind,
  RecurringExpenseOut,
  CreateRecurringBody,
} from "../../api/types";

/** Convert Persian digits to Latin so parseInt works on typed input. */
function normalizeDigits(input: string): string {
  return input.replace(/[۰-۹]/g, (ch) =>
    String(ch.charCodeAt(0) - "۰".charCodeAt(0)),
  );
}

interface Props {
  initial?: RecurringExpenseOut | null;
  saving: boolean;
  onSubmit: (body: CreateRecurringBody) => void;
  onCancel: () => void;
}

/** Create/edit form for a recurring template. Amount is fixed but editable. */
export default function RecurringForm({ initial, saving, onSubmit, onCancel }: Props) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const currency = user?.currency ?? "IRR";
  const { categories, loading: catsLoading } = useCategories();

  const [name, setName] = useState(initial?.name ?? "");
  const [kind, setKind] = useState<CategoryKind>(initial?.type ?? "expense");
  const amount = useAmountInput(CURRENCIES[currency].minorUnits);
  const [categoryId, setCategoryId] = useState<number | null>(initial?.category_id ?? null);
  const [day, setDay] = useState(initial ? String(initial.day_of_month) : "1");

  // Seed the amount field from the initial template (edit mode).
  useEffect(() => {
    if (initial) amount.setLatin(String(fromMinor(initial.amount, currency)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial?.id, currency]);

  const dayNum = parseInt(normalizeDigits(day), 10);
  const validDay = !isNaN(dayNum) && dayNum >= 1 && dayNum <= 31;
  const parsedAmount = parseFloat(amount.latin);
  const valid = name.trim() !== "" && parsedAmount > 0 && validDay;

  function handleSubmit() {
    if (!valid) return;
    onSubmit({
      name: name.trim(),
      type: kind,
      amount: toMinor(amount.latin, currency),
      category_id: categoryId,
      day_of_month: dayNum,
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={t("recurring.name_placeholder")}
        className="bg-card border border-border rounded-3xl px-4 py-2.5 text-foreground outline-none focus:ring-2 focus:ring-accent"
      />

      <div className="flex rounded-3xl overflow-hidden border border-border bg-background/60">
        <button
          type="button"
          onClick={() => { setKind("expense"); setCategoryId(null); }}
          className={`flex-1 py-2.5 text-sm font-semibold ${kind === "expense" ? "bg-negative text-white" : "text-muted"}`}
        >
          {t("addTransaction.expense")}
        </button>
        <button
          type="button"
          onClick={() => { setKind("income"); setCategoryId(null); }}
          className={`flex-1 py-2.5 text-sm font-semibold ${kind === "income" ? "bg-positive text-white" : "text-muted"}`}
        >
          {t("addTransaction.income")}
        </button>
      </div>

      <input
        ref={amount.ref}
        type="text"
        inputMode="decimal"
        dir="ltr"
        value={amount.display}
        onChange={amount.onChange}
        placeholder="0"
        className="text-2xl font-bold text-foreground bg-card border border-border rounded-3xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-accent text-center"
      />

      <label className="flex items-center justify-between gap-3 text-sm text-muted">
        {t("recurring.day_of_month")}
        <input
          type="text"
          inputMode="numeric"
          value={day}
          onChange={(e) => setDay(e.target.value)}
          className="w-20 bg-card border border-border rounded-2xl px-3 py-2 text-foreground text-center outline-none focus:ring-2 focus:ring-accent"
        />
      </label>

      {!catsLoading && (
        <CategoryPicker categories={categories} kind={kind} selectedId={categoryId} onSelect={setCategoryId} />
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-3 rounded-3xl font-semibold bg-muted/20 text-foreground"
        >
          {t("recurring.cancel")}
        </button>
        <button
          type="button"
          disabled={!valid || saving}
          onClick={handleSubmit}
          className={`flex-1 py-3 rounded-3xl font-bold text-white ${valid && !saving ? "aurora glow" : "bg-muted/30 cursor-not-allowed"}`}
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : t("recurring.save")}
        </button>
      </div>
    </div>
  );
}
