import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../auth/useAuth";
import { formatMoney } from "../../lib/currency";
import { bucketByJalaliMonth } from "./bucketByJalaliMonth";
import type { SummaryByDay } from "../../api/types";

interface TrendBarsProps {
  byDay: SummaryByDay[];
}

export default function TrendBars({ byDay }: TrendBarsProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const currency = user?.currency ?? "IRR";

  const buckets = bucketByJalaliMonth(byDay);

  if (buckets.length === 0) {
    return (
      <div className="glass rounded-3xl p-4 flex flex-col items-center justify-center min-h-[180px]">
        <p className="text-muted text-sm">{t("home.trend_empty")}</p>
      </div>
    );
  }

  const data = buckets.map((b) => ({
    name: b.label,
    [t("home.income")]: b.income,
    [t("home.expense")]: b.expense,
  }));

  return (
    <div className="glass rounded-3xl p-4">
      <h3 className="text-sm font-semibold text-foreground mb-2">
        {t("home.monthly_trend")}
      </h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} barCategoryGap="20%" barGap={4}>
          <XAxis
            dataKey="name"
            tick={{ fontFamily: "Vazirmatn", fontSize: 11 }}
            reversed={true}
          />
          <YAxis
            orientation="right"
            tick={{ fontFamily: "Vazirmatn", fontSize: 10 }}
            tickFormatter={(v: number) => formatMoney(v, currency)}
            width={80}
          />
          <Tooltip
            formatter={(value: number) => formatMoney(value, currency)}
            contentStyle={{ direction: "rtl", fontFamily: "Vazirmatn" }}
          />
          <Legend
            wrapperStyle={{
              direction: "rtl",
              fontFamily: "Vazirmatn",
              fontSize: "12px",
            }}
          />
          <Bar
            dataKey={t("home.income")}
            fill="#22c55e"
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey={t("home.expense")}
            fill="#ef4444"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
