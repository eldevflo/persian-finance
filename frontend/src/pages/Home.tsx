import { useState, useCallback, useEffect, useRef } from "react";
import { toGregorian, toJalaali } from "jalaali-js";
import { useSummary } from "../features/summary/useSummary";
import SpendingDonut from "../features/summary/SpendingDonut";
import TrendBars from "../features/summary/TrendBars";
import { listTransactions } from "../api/transactions";
import { syncIncome } from "../api/onboarding";
import { useAuth } from "../auth/useAuth";
import { formatMoney } from "../lib/currency";
import { jalaliMonthKey, formatJalaliMonth } from "../lib/dates";
import type { TransactionOut } from "../api/types";
import { useRecurring } from "../features/recurring/useRecurring";
import RecurringManagerSheet from "../features/recurring/RecurringManagerSheet";
import HomeHeader from "./home/HomeHeader";
import MascotCard from "./home/MascotCard";
import QuickActions from "./home/QuickActions";
import DueRecurring from "./home/DueRecurring";
import RecentTransactions from "./home/RecentTransactions";

function currentJalaliMonthRange(): { from: string; to: string } {
  const now = new Date();
  const { jy, jm } = toJalaali(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const { gy: gy1, gm: gm1, gd: gd1 } = toGregorian(jy, jm, 1);
  const from = `${gy1}-${String(gm1).padStart(2, "0")}-${String(gd1).padStart(2, "0")}`;
  let nextJm = jm + 1, nextJy = jy;
  if (nextJm > 12) { nextJm = 1; nextJy += 1; }
  const { gy: gy2, gm: gm2, gd: gd2 } = toGregorian(nextJy, nextJm, 1);
  const nextFirst = new Date(gy2, gm2 - 1, gd2);
  nextFirst.setDate(nextFirst.getDate() - 1);
  const to = `${nextFirst.getFullYear()}-${String(nextFirst.getMonth() + 1).padStart(2, "0")}-${String(nextFirst.getDate()).padStart(2, "0")}`;
  return { from, to };
}

export default function Home() {
  const { user } = useAuth();
  const currency = user?.currency ?? "IRR";
  const [hidden, setHidden] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);
  const monthLabel = formatJalaliMonth(jalaliMonthKey(todayIso));
  const isNightTime = (() => { const h = new Date().getHours(); return h >= 20 || h < 5; })();

  const money = (minor: number) => hidden ? "••••••" : formatMoney(minor, currency);

  const range = currentJalaliMonthRange();
  const { summary, loading: summaryLoading, error: summaryError, reload: reloadSummary } = useSummary(range);

  const [recentTxns, setRecentTxns] = useState<TransactionOut[]>([]);
  const [recentLoading, setRecentLoading] = useState(true);
  const [recentTick, setRecentTick] = useState(0);
  const reloadRecent = useCallback(() => setRecentTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    setRecentLoading(true);
    listTransactions({ limit: 5 })
      .then((res) => { if (!cancelled) { setRecentTxns(res.items); setRecentLoading(false); } })
      .catch(() => { if (!cancelled) setRecentLoading(false); });
    return () => { cancelled = true; };
  }, [recentTick]);

  useEffect(() => {
    function onTxnCreated() { reloadSummary(); reloadRecent(); }
    window.addEventListener("transaction-created", onTxnCreated);
    return () => window.removeEventListener("transaction-created", onTxnCreated);
  }, [reloadSummary, reloadRecent]);

  const incomeSyncedRef = useRef(false);
  useEffect(() => {
    if (incomeSyncedRef.current || user?.monthly_income == null) return;
    incomeSyncedRef.current = true;
    syncIncome({ month_key: jalaliMonthKey(todayIso), occurred_on: range.from })
      .then(() => { reloadSummary(); reloadRecent(); })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { templates, due, reload: reloadRecurring } = useRecurring();
  const [managerOpen, setManagerOpen] = useState(false);

  const openAdd = () => window.dispatchEvent(new Event("open-add-transaction"));

  return (
    <div className="flex flex-col gap-5 pb-4">
      <HomeHeader
        displayName={user?.display_name ?? undefined}
        monthlyIncome={user?.monthly_income}
        monthLabel={monthLabel}
        summary={summary}
        hidden={hidden}
        onToggleHidden={() => setHidden((h) => !h)}
        money={money}
        isNightTime={isNightTime}
      />

      <div className="px-4 flex flex-col gap-5">
        {summary && <MascotCard income={summary.income} expense={summary.expense} />}

        <QuickActions onAdd={openAdd} onManageRecurring={() => setManagerOpen(true)} />

        <DueRecurring due={due} money={money} onChanged={reloadRecurring} />

        {summaryLoading && (
          <div className="flex justify-center py-6">
            <div className="w-8 h-8 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
          </div>
        )}
        {summaryError && <p className="text-negative text-sm text-center">{summaryError}</p>}
        {summary && (
          <>
            <SpendingDonut categories={summary.by_category} />
            <TrendBars byDay={summary.by_day} />
          </>
        )}

        <RecentTransactions transactions={recentTxns} loading={recentLoading} money={money} />
      </div>

      <RecurringManagerSheet
        open={managerOpen}
        onClose={() => setManagerOpen(false)}
        templates={templates}
        money={money}
        onChanged={reloadRecurring}
      />
    </div>
  );
}
