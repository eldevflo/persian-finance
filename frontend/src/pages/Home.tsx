import { useState, useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toJalaali, toGregorian } from "jalaali-js";
import { useSummary } from "../features/summary/useSummary";
import SummaryCards from "../features/summary/SummaryCards";
import SpendingDonut from "../features/summary/SpendingDonut";
import TrendBars from "../features/summary/TrendBars";
import { listTransactions } from "../api/transactions";
import { useAuth } from "../auth/useAuth";
import { formatMoney } from "../lib/currency";
import { toJalali } from "../lib/dates";
import type { TransactionOut } from "../api/types";

/** Compute the first and last day of the current Jalali month as ISO strings. */
function currentJalaliMonthRange(): { from: string; to: string } {
  const now = new Date();
  const { jy, jm } = toJalaali(
    now.getFullYear(),
    now.getMonth() + 1,
    now.getDate()
  );

  // First day of this Jalali month → Gregorian
  const { gy: gy1, gm: gm1, gd: gd1 } = toGregorian(jy, jm, 1);
  const from = `${gy1}-${String(gm1).padStart(2, "0")}-${String(gd1).padStart(2, "0")}`;

  // Last day: first day of next Jalali month minus 1 day
  let nextJm = jm + 1;
  let nextJy = jy;
  if (nextJm > 12) {
    nextJm = 1;
    nextJy += 1;
  }
  const { gy: gy2, gm: gm2, gd: gd2 } = toGregorian(nextJy, nextJm, 1);
  const nextFirst = new Date(gy2, gm2 - 1, gd2);
  nextFirst.setDate(nextFirst.getDate() - 1);
  const to = `${nextFirst.getFullYear()}-${String(nextFirst.getMonth() + 1).padStart(2, "0")}-${String(nextFirst.getDate()).padStart(2, "0")}`;

  return { from, to };
}

export default function Home() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const currency = user?.currency ?? "IRR";

  const range = currentJalaliMonthRange();
  const { summary, loading: summaryLoading, error: summaryError, reload: reloadSummary } = useSummary(range);

  const [recentTxns, setRecentTxns] = useState<TransactionOut[]>([]);
  const [recentLoading, setRecentLoading] = useState(true);
  const [recentTick, setRecentTick] = useState(0);

  const reloadRecent = useCallback(() => {
    setRecentTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setRecentLoading(true);
    listTransactions({ limit: 5 })
      .then((res) => {
        if (!cancelled) {
          setRecentTxns(res.items);
          setRecentLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setRecentLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [recentTick]);

  // Listen for transaction-created events dispatched by AddTransactionSheet
  useEffect(() => {
    function onTxnCreated() {
      reloadSummary();
      reloadRecent();
    }
    window.addEventListener("transaction-created", onTxnCreated);
    return () => window.removeEventListener("transaction-created", onTxnCreated);
  }, [reloadSummary, reloadRecent]);

  return (
    <div className="flex flex-col gap-4 py-4">
      {/* Summary Cards */}
      {summaryLoading && (
        <div className="flex justify-center py-6">
          <div className="w-8 h-8 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
        </div>
      )}
      {summaryError && (
        <p className="text-negative text-sm text-center px-4">{summaryError}</p>
      )}
      {summary && (
        <>
          <SummaryCards summary={summary} />

          {/* Spending Donut */}
          <SpendingDonut categories={summary.by_category} />

          {/* Trend Bars */}
          <TrendBars byDay={summary.by_day} />
        </>
      )}

      {/* Recent Transactions */}
      <div className="bg-card rounded-3xl shadow-md p-4 mx-4">
        <h3 className="text-sm font-semibold text-foreground mb-3">
          {t("home.recent_transactions")}
        </h3>
        {recentLoading ? (
          <div className="flex justify-center py-4">
            <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
          </div>
        ) : recentTxns.length === 0 ? (
          <p className="text-muted text-sm text-center py-4">
            {t("home.no_transactions")}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {recentTxns.map((txn) => (
              <li
                key={txn.id}
                data-testid={`recent-txn-${txn.id}`}
                className="flex items-center justify-between gap-2 py-2 border-b border-muted/10 last:border-0"
              >
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-sm text-foreground truncate">
                    {t("home.category_placeholder")}
                  </span>
                  <span className="text-xs text-muted">
                    {toJalali(txn.occurred_on)}
                  </span>
                </div>
                <span
                  className={`text-sm font-semibold shrink-0 ${
                    txn.type === "income" ? "text-positive" : "text-negative"
                  }`}
                >
                  {txn.type === "expense" ? "−" : "+"}
                  {formatMoney(txn.amount, currency)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Bottom spacer for the fixed "+" button */}
      <div className="h-4" />
    </div>
  );
}
