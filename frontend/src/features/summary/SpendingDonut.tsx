import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../auth/useAuth";
import { formatMoney } from "../../lib/currency";
import type { SummaryByCategory } from "../../api/types";

/** Map a color_key to a hex color for chart slices. Keys mirror the backend
 * seed (`backend/app/seed.py`) — keep them in sync or categories fall through
 * to the fallback palette and collide (e.g. two slices rendering the same hue). */
export const COLOR_MAP: Record<string, string> = {
  red: "#ef4444",
  orange: "#f97316",
  yellow: "#eab308",
  green: "#22c55e",
  teal: "#14b8a6",
  blue: "#3b82f6",
  indigo: "#6366f1",
  purple: "#a855f7",
  pink: "#ec4899",
  brown: "#a16207",
  coral: "#fb7185",
  gray: "#6b7280",
};

export function sliceColor(colorKey: string, index: number): string {
  if (colorKey in COLOR_MAP) return COLOR_MAP[colorKey];
  // Fallback palette for unknown keys
  const fallback = [
    "#3b82f6",
    "#f97316",
    "#22c55e",
    "#ec4899",
    "#a855f7",
    "#eab308",
  ];
  return fallback[index % fallback.length];
}

interface SpendingDonutProps {
  categories: SummaryByCategory[];
}

export default function SpendingDonut({ categories }: SpendingDonutProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const currency = user?.currency ?? "IRR";

  if (categories.length === 0) {
    return (
      <div className="glass rounded-3xl p-4 flex flex-col items-center justify-center min-h-[180px]">
        <p className="text-muted text-sm">{t("home.donut_empty")}</p>
      </div>
    );
  }

  const data = categories.map((c) => ({
    name: c.name,
    value: c.amount,
    colorKey: c.color_key,
  }));

  return (
    <div className="glass rounded-3xl p-4">
      <h3 className="text-sm font-semibold text-foreground mb-2">
        {t("home.spending_by_category")}
      </h3>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={90}
            paddingAngle={2}
          >
            {data.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={sliceColor(entry.colorKey, index)}
              />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number) => formatMoney(value, currency)}
            contentStyle={{ direction: "rtl", fontFamily: "Vazirmatn" }}
          />
          <Legend
            iconType="circle"
            formatter={(value) => value}
            wrapperStyle={{
              direction: "rtl",
              fontFamily: "Vazirmatn",
              fontSize: "12px",
              paddingLeft: "4px",
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
