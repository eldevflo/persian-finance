import { useState, useCallback, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Settings,
  Hand,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
} from "lucide-react";
import { toJalaali, toGregorian } from "jalaali-js";
import { useSummary } from "../features/summary/useSummary";
import SpendingDonut from "../features/summary/SpendingDonut";
import TrendBars from "../features/summary/TrendBars";
import { listTransactions } from "../api/transactions";
import { syncIncome } from "../api/onboarding";
import { useAuth } from "../auth/useAuth";
import { formatMoney } from "../lib/currency";
import { toJalali, jalaliMonthKey, formatJalaliMonth } from "../lib/dates";
import { prefersReducedMotion } from "../motion/presets";
import type { TransactionOut } from "../api/types";

/** Time-of-day Persian greeting. */
function greeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return "صبح بخیر";
  if (h >= 12 && h < 17) return "ظهر بخیر";
  if (h >= 17 && h < 20) return "عصر بخیر";
  return "شب بخیر";
}

/** Compute the first and last day of the current Jalali month as ISO strings. */
function currentJalaliMonthRange(): { from: string; to: string } {
  const now = new Date();
  const { jy, jm } = toJalaali(
    now.getFullYear(),
    now.getMonth() + 1,
    now.getDate(),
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
  const [hidden, setHidden] = useState(false);
  const reduced = prefersReducedMotion();
  const navigate = useNavigate();

  const todayIso = new Date().toISOString().slice(0, 10);
  const monthLabel = formatJalaliMonth(jalaliMonthKey(todayIso));

  function money(minor: number) {
    return hidden ? "••••••" : formatMoney(minor, currency);
  }

  const range = currentJalaliMonthRange();
  const {
    summary,
    loading: summaryLoading,
    error: summaryError,
    reload: reloadSummary,
  } = useSummary(range);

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
    return () =>
      window.removeEventListener("transaction-created", onTxnCreated);
  }, [reloadSummary, reloadRecent]);

  // Sync monthly income transaction on mount (once per mount).
  const incomeSyncedRef = useRef(false);
  useEffect(() => {
    if (incomeSyncedRef.current) return;
    if (user?.monthly_income == null) return;
    incomeSyncedRef.current = true;
    syncIncome({
      month_key: jalaliMonthKey(todayIso),
      occurred_on: range.from,
    })
      .then(() => {
        reloadSummary();
        reloadRecent();
      })
      .catch(() => {
        // Silently ignore — do not crash the page
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openAdd = () => window.dispatchEvent(new Event("open-add-transaction"));

  return (
    <div className="flex flex-col gap-5 pb-4">
      {/* Full-bleed gradient header — reaches the top of the page */}
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 28 }}
        className="aurora glow relative overflow-hidden rounded-b-3xl px-5 pt-12 pb-7 text-white"
      >
        {/* soft inner highlight */}
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              "radial-gradient(120% 80% at 80% 0%, rgba(255,255,255,0.22), transparent 60%)",
          }}
          aria-hidden="true"
        />

        {/* top row: greeting (over the header) + controls */}
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-3">
            <motion.div
              initial={reduced ? false : { rotate: 0 }}
              animate={reduced ? {} : { rotate: [0, 16, -8, 14, 0] }}
              transition={{ duration: 1.1, delay: 0.35, ease: "easeInOut" }}
              style={{ transformOrigin: "70% 80%" }}
              className="h-11 w-11 rounded-full bg-white/15 ring-1 ring-white/25 backdrop-blur-sm flex items-center justify-center"
              aria-hidden="true"
            >
              <Hand className="h-6 w-6" />
            </motion.div>
            <div className="flex flex-col leading-tight">
              <span className="text-xs text-white/75">{greeting()}</span>
              <span className="text-base font-bold">
                {user?.display_name || "دوست عزیز"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHidden((h) => !h)}
              aria-label={hidden ? "نمایش مبلغ" : "پنهان کردن مبلغ"}
              className="h-9 w-9 rounded-full bg-white/10 ring-1 ring-white/20 flex items-center justify-center text-white/85 hover:text-white transition"
            >
              {hidden ? (
                <EyeOff className="h-5 w-5" />
              ) : (
                <Eye className="h-5 w-5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate("/settings")}
              aria-label="تنظیمات"
              className="h-9 w-9 rounded-full bg-white/10 ring-1 ring-white/20 flex items-center justify-center text-white/85 hover:text-white transition"
            >
              <Settings className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* centered balance */}
        <div className="relative mt-6 text-center">
          <span className="text-sm text-white/75">
            موجودی خالص · {monthLabel}
          </span>
          <div
            className="mt-1 text-[2.75rem] leading-tight font-extrabold tracking-tight"
            data-testid="net-amount"
          >
            {summary ? money(summary.net) : "—"}
          </div>
        </div>

        {/* Monthly income reference (only when set) */}
        {user?.monthly_income != null && (
          <div className="relative mt-3 flex justify-center">
            <div className="flex items-center gap-2 rounded-2xl bg-white/10 ring-1 ring-white/15 px-3.5 py-1.5">
              <span className="text-[11px] text-white/70">
                {t("home.monthly_income")}
              </span>
              <span
                className="text-xs font-semibold text-white/90"
                data-testid="monthly-income"
              >
                {money(user.monthly_income)}
              </span>
            </div>
          </div>
        )}

        {/* income / expense pills */}
        <div className="relative mt-5 flex justify-center gap-3">
          <div className="flex items-center gap-2 rounded-3xl bg-white/10 ring-1 ring-white/15 px-3.5 py-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15">
              <ArrowUpRight className="h-4 w-4" />
            </span>
            <div className="flex flex-col leading-tight">
              <span className="text-[11px] text-white/70">
                {t("home.income")}
              </span>
              <span
                className="text-sm font-semibold"
                data-testid="income-amount"
              >
                {summary ? money(summary.income) : "—"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-3xl bg-white/10 ring-1 ring-white/15 px-3.5 py-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15">
              <ArrowDownRight className="h-4 w-4" />
            </span>
            <div className="flex flex-col leading-tight">
              <span className="text-[11px] text-white/70">
                {t("home.expense")}
              </span>
              <span
                className="text-sm font-semibold"
                data-testid="expense-amount"
              >
                {summary ? money(summary.expense) : "—"}
              </span>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Padded content below the header */}
      <div className="px-4 flex flex-col gap-5">
        {/* Quick actions */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={openAdd}
            className="glass rounded-3xl py-3 flex items-center justify-center gap-2 text-foreground font-semibold active:scale-[0.98] transition"
          >
            <Plus className="h-5 w-5 text-negative" />
            {t("home.expense")}
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="glass rounded-3xl py-3 flex items-center justify-center gap-2 text-foreground font-semibold active:scale-[0.98] transition"
          >
            <Plus className="h-5 w-5 text-positive" />
            {t("home.income")}
          </button>
        </div>

        {summaryLoading && (
          <div className="flex justify-center py-6">
            <div className="w-8 h-8 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
          </div>
        )}
        {summaryError && (
          <p className="text-negative text-sm text-center">{summaryError}</p>
        )}
        {summary && (
          <>
            {/* Spending Donut */}
            <SpendingDonut categories={summary.by_category} />

            {/* Trend Bars */}
            <TrendBars byDay={summary.by_day} />
          </>
        )}

        {/* Recent Transactions */}
        <div className="glass rounded-3xl p-4">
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
                    {money(txn.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
