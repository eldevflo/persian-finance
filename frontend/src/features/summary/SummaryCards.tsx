import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { useAuth } from "../../auth/useAuth";
import { formatMoney } from "../../lib/currency";
import type { SummaryOut } from "../../api/types";
import { getMotionPreset, prefersReducedMotion } from "../../motion/presets";

interface SummaryCardsProps {
  summary: SummaryOut;
}

export default function SummaryCards({ summary }: SummaryCardsProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const currency = user?.currency ?? "IRR";
  const reduced = prefersReducedMotion();
  const cardPreset = getMotionPreset("cardEntrance", reduced);

  return (
    <div className="grid grid-cols-3 gap-3 px-4 py-3">
      {/* Income */}
      <motion.div
        className="bg-card rounded-3xl shadow-md p-3 flex flex-col gap-1"
        initial={cardPreset.initial}
        animate={cardPreset.animate}
        transition={{ ...cardPreset.transition, delay: 0 }}
      >
        <span className="text-xs text-muted">{t("home.income")}</span>
        <span
          data-testid="income-amount"
          className="text-sm font-semibold text-positive truncate"
        >
          {formatMoney(summary.income, currency)}
        </span>
      </motion.div>

      {/* Expense */}
      <motion.div
        className="bg-card rounded-3xl shadow-md p-3 flex flex-col gap-1"
        initial={cardPreset.initial}
        animate={cardPreset.animate}
        transition={{ ...cardPreset.transition, delay: 0.05 }}
      >
        <span className="text-xs text-muted">{t("home.expense")}</span>
        <span
          data-testid="expense-amount"
          className="text-sm font-semibold text-negative truncate"
        >
          {formatMoney(summary.expense, currency)}
        </span>
      </motion.div>

      {/* Net — emphasized */}
      <motion.div
        className="bg-accent rounded-3xl shadow-lg p-3 flex flex-col gap-1"
        initial={cardPreset.initial}
        animate={cardPreset.animate}
        transition={{ ...cardPreset.transition, delay: 0.1 }}
      >
        <span className="text-xs text-white/80">{t("home.net")}</span>
        <span
          data-testid="net-amount"
          className={`text-sm font-bold truncate ${
            summary.net >= 0 ? "text-positive" : "text-negative"
          } text-white`}
        >
          {formatMoney(summary.net, currency)}
        </span>
      </motion.div>
    </div>
  );
}
