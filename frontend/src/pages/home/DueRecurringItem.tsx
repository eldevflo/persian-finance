import { useTranslation } from "react-i18next";
import { CalendarClock, Check, X } from "lucide-react";
import { toJalali } from "../../lib/dates";
import type { DueRecurringOut } from "../../api/types";

interface Props {
  item: DueRecurringOut;
  money: (minor: number) => string;
  onConfirm: (item: DueRecurringOut) => void;
  onSkip: (item: DueRecurringOut) => void;
  busy?: boolean;
}

export default function DueRecurringItem({
  item,
  money,
  onConfirm,
  onSkip,
  busy = false,
}: Props) {
  const { t } = useTranslation();

  return (
    <div className="glass rounded-3xl p-3 flex items-center gap-3">
      <span
        className={`w-9 h-9 shrink-0 rounded-xl flex items-center justify-center ${
          item.type === "expense"
            ? "bg-red-100 text-red-700"
            : "bg-green-100 text-green-700"
        }`}
        aria-hidden="true"
      >
        <CalendarClock className="h-4 w-4" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground truncate">{item.name}</p>
        <p className="text-xs text-muted">
          {money(item.amount)} · {t("recurring.due_on")} {toJalali(item.due_on)}
        </p>
      </div>

      <button
        type="button"
        onClick={() => onSkip(item)}
        disabled={busy}
        aria-label={t("recurring.skip")}
        className="w-10 h-10 shrink-0 flex items-center justify-center rounded-full bg-muted/20 hover:bg-muted/40 transition disabled:opacity-50"
      >
        <X className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => onConfirm(item)}
        disabled={busy}
        aria-label={t("recurring.confirm")}
        className="w-10 h-10 shrink-0 flex items-center justify-center rounded-full bg-positive text-white hover:opacity-90 transition disabled:opacity-50"
      >
        <Check className="h-4 w-4" />
      </button>
    </div>
  );
}
