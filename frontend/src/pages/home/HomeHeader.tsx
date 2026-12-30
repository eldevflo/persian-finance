import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { Eye, EyeOff, Settings, ArrowUpRight, ArrowDownRight } from "lucide-react";
import HeaderParticles from "../../components/HeaderParticles";
import mascotWelcome from "../../assets/mascot/moneo-welcome-cutout.png";
import type { SummaryOut } from "../../api/types";

function greeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return "صبح بخیر";
  if (h >= 12 && h < 17) return "ظهر بخیر";
  if (h >= 17 && h < 20) return "عصر بخیر";
  return "شب بخیر";
}

interface Props {
  displayName: string | undefined;
  monthlyIncome: number | null | undefined;
  monthLabel: string;
  summary: SummaryOut | null;
  hidden: boolean;
  onToggleHidden: () => void;
  money: (minor: number) => string;
  isNightTime: boolean;
}

export default function HomeHeader({
  displayName,
  monthlyIncome,
  monthLabel,
  summary,
  hidden,
  onToggleHidden,
  money,
  isNightTime,
}: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <motion.header
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 28 }}
      className={`${isNightTime ? "aurora-night" : "aurora"} glow relative overflow-hidden rounded-b-3xl px-5 pt-[calc(env(safe-area-inset-top)+3rem)] pb-7 text-white`}
    >
      <HeaderParticles />
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            "radial-gradient(120% 80% at 80% 0%, rgba(255,255,255,0.22), transparent 60%)",
        }}
        aria-hidden="true"
      />

      {/* Top row */}
      <div className="relative flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className="relative h-14 w-12 flex items-end justify-center flex-shrink-0"
            aria-hidden="true"
          >
            <span
              className="mascot-glow"
              style={{ background: "rgba(255,255,255,0.55)" }}
            />
            <img
              src={mascotWelcome}
              alt=""
              className="mascot-float relative z-10 h-14 w-auto max-w-none object-contain"
            />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-xs text-white/75">{greeting()}</span>
            <span className="text-base font-bold">
              {displayName || "دوست عزیز"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleHidden}
            aria-label={hidden ? "نمایش مبلغ" : "پنهان کردن مبلغ"}
            className="h-9 w-9 rounded-full bg-white/10 ring-1 ring-white/20 flex items-center justify-center text-white/85 hover:text-white transition"
          >
            {hidden ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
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

      {/* Balance */}
      <div className="relative mt-6 text-center">
        <span className="text-sm text-white/75">موجودی خالص · {monthLabel}</span>
        <div
          className="mt-1 text-[2.75rem] leading-tight font-extrabold tracking-tight"
          data-testid="net-amount"
        >
          {summary ? money(summary.net) : "—"}
        </div>
      </div>

      {/* Monthly income pill */}
      {monthlyIncome != null && (
        <div className="relative mt-3 flex justify-center">
          <div className="flex items-center gap-2 rounded-2xl bg-white/10 ring-1 ring-white/15 px-3.5 py-1.5">
            <span className="text-[11px] text-white/70">{t("home.monthly_income")}</span>
            <span className="text-xs font-semibold text-white/90" data-testid="monthly-income">
              {money(monthlyIncome)}
            </span>
          </div>
        </div>
      )}

      {/* Income / expense pills */}
      <div className="relative mt-5 flex justify-center gap-3">
        {(
          [
            { key: "income", icon: ArrowUpRight, testId: "income-amount", value: summary?.income },
            { key: "expense", icon: ArrowDownRight, testId: "expense-amount", value: summary?.expense },
          ] as const
        ).map(({ key, icon: Icon, testId, value }) => (
          <div
            key={key}
            className="flex items-center gap-2 rounded-3xl bg-white/10 ring-1 ring-white/15 px-3.5 py-2"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15">
              <Icon className="h-4 w-4" />
            </span>
            <div className="flex flex-col leading-tight">
              <span className="text-[11px] text-white/70">{t(`home.${key}`)}</span>
              <span className="text-sm font-semibold" data-testid={testId}>
                {value != null ? money(value) : "—"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </motion.header>
  );
}
