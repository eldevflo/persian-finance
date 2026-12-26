import { useTranslation } from "react-i18next";
import { toJalali } from "../../lib/dates";
import type { TransactionOut } from "../../api/types";

interface Props {
  transactions: TransactionOut[];
  loading: boolean;
  money: (minor: number) => string;
}

export default function RecentTransactions({ transactions, loading, money }: Props) {
  const { t } = useTranslation();

  return (
    <div className="glass rounded-3xl p-4">
      <h3 className="text-sm font-semibold text-foreground mb-3">
        {t("home.recent_transactions")}
      </h3>

      {loading ? (
        <div className="flex justify-center py-4">
          <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
        </div>
      ) : transactions.length === 0 ? (
        <p className="text-muted text-sm text-center py-4">{t("home.no_transactions")}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {transactions.map((txn) => (
            <li
              key={txn.id}
              data-testid={`recent-txn-${txn.id}`}
              className="flex items-center justify-between gap-2 py-2 border-b border-muted/10 last:border-0"
            >
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-sm text-foreground truncate">
                  {t("home.category_placeholder")}
                </span>
                <span className="text-xs text-muted">{toJalali(txn.occurred_on)}</span>
              </div>
              <span
                className={`text-sm font-semibold shrink-0 ${
                  txn.type === "income" ? "text-positive" : "text-negative"
                }`}
              >
                {txn.type === "expense" ? "−" : "+"}
                {money(txn.amount)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
