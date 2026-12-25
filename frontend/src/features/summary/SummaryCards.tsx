import { useTranslation } from "react-i18next";
import { useAuth } from "../../auth/useAuth";
import { formatMoney } from "../../lib/currency";
import type { SummaryOut } from "../../api/types";

interface SummaryCardsProps {
  summary: SummaryOut;
}

export default function SummaryCards({ summary }: SummaryCardsProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const currency = user?.currency ?? "IRR";

  return (
    <div className="grid grid-cols-3 gap-3 px-4 py-3">
      {/* Income */}
      <div className="bg-card rounded-2xl shadow-md p-3 flex flex-col gap-1">
        <span className="text-xs text-muted">{t("home.income")}</span>
        <span
          data-testid="income-amount"
          className="text-sm font-semibold text-positive truncate"
        >
          {formatMoney(summary.income, currency)}
        </span>
      </div>

      {/* Expense */}
      <div className="bg-card rounded-2xl shadow-md p-3 flex flex-col gap-1">
        <span className="text-xs text-muted">{t("home.expense")}</span>
        <span
          data-testid="expense-amount"
          className="text-sm font-semibold text-negative truncate"
        >
          {formatMoney(summary.expense, currency)}
        </span>
      </div>

      {/* Net — emphasized */}
      <div className="bg-accent rounded-2xl shadow-lg p-3 flex flex-col gap-1">
        <span className="text-xs text-white/80">{t("home.net")}</span>
        <span
          data-testid="net-amount"
          className={`text-sm font-bold truncate ${
            summary.net >= 0 ? "text-positive" : "text-negative"
          } text-white`}
        >
          {formatMoney(summary.net, currency)}
        </span>
      </div>
    </div>
  );
}
