/**
 * TransactionList — renders a list of transactions grouped by Jalali date.
 * Each row shows category image/name, optional note, and amount colored by type.
 */
import { useTranslation } from "react-i18next";
import { deleteTransaction } from "../../api/transactions";
import { formatMoney } from "../../lib/currency";
import { useAuth } from "../../auth/useAuth";
import { groupByJalaliDate } from "./groupByJalaliDate";
import type { TransactionOut, CategoryOut } from "../../api/types";

// Category image_key → emoji/icon fallback
const IMAGE_KEY_FALLBACK: Record<string, string> = {
  food: "🍽",
  salary: "💰",
  transport: "🚌",
  shopping: "🛍",
  health: "🏥",
  entertainment: "🎬",
  home: "🏠",
  education: "📚",
  gift: "🎁",
  other: "📌",
};

function categoryEmoji(imageKey: string): string {
  return IMAGE_KEY_FALLBACK[imageKey] ?? "📌";
}

interface TransactionRowProps {
  txn: TransactionOut;
  category: CategoryOut | undefined;
  onEdit: (txn: TransactionOut) => void;
  onDeleted: () => void;
}

function TransactionRow({
  txn,
  category,
  onEdit,
  onDeleted,
}: TransactionRowProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const currency = user?.currency ?? "IRR";

  const catName = category?.name ?? t("transactions.no_category");
  const emoji = category ? categoryEmoji(category.image_key) : "📌";
  const amountClass = txn.type === "income" ? "text-positive" : "text-negative";
  const prefix = txn.type === "income" ? "+" : "−";

  async function handleDelete() {
    try {
      await deleteTransaction(txn.id);
      onDeleted();
    } catch {
      // silent fail — parent can add error handling
    }
  }

  return (
    <div className="glass flex items-center gap-3 py-3 px-4 rounded-3xl">
      {/* Category icon */}
      <div className="w-10 h-10 flex items-center justify-center rounded-xl bg-muted/10 text-xl flex-shrink-0">
        {emoji}
      </div>

      {/* Main info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">
          {catName}
        </p>
        {txn.note && (
          <p className="text-xs text-muted truncate mt-0.5">{txn.note}</p>
        )}
      </div>

      {/* Amount */}
      <span className={`text-sm font-bold ${amountClass} flex-shrink-0`}>
        {prefix}
        {formatMoney(txn.amount, currency)}
      </span>

      {/* Actions */}
      <div className="flex gap-1 flex-shrink-0">
        <button
          type="button"
          data-testid={`edit-txn-${txn.id}`}
          onClick={() => onEdit(txn)}
          aria-label={t("transactions.edit")}
          className="w-7 h-7 flex items-center justify-center rounded-full bg-muted/10 hover:bg-muted/20 transition text-muted text-xs"
        >
          ✏️
        </button>
        <button
          type="button"
          data-testid={`delete-txn-${txn.id}`}
          onClick={handleDelete}
          aria-label={t("transactions.delete")}
          className="w-7 h-7 flex items-center justify-center rounded-full bg-muted/10 hover:bg-red-100 transition text-muted hover:text-negative text-xs"
        >
          🗑️
        </button>
      </div>
    </div>
  );
}

interface TransactionListProps {
  items: TransactionOut[];
  categories?: CategoryOut[];
  onEdit: (txn: TransactionOut) => void;
  onDeleted: () => void;
}

export default function TransactionList({
  items,
  categories = [],
  onEdit,
  onDeleted,
}: TransactionListProps) {
  const { t } = useTranslation();
  const groups = groupByJalaliDate(items);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <span className="text-4xl">📋</span>
        <p className="text-muted text-sm">{t("transactions.empty")}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4" dir="rtl">
      {groups.map((group) => (
        <section key={group.key}>
          <h3 className="text-xs font-semibold text-muted mb-2 px-1">
            {group.label}
          </h3>
          <div className="flex flex-col gap-2">
            {group.items.map((txn) => (
              <TransactionRow
                key={txn.id}
                txn={txn}
                category={categories.find((c) => c.id === txn.category_id)}
                onEdit={onEdit}
                onDeleted={onDeleted}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
