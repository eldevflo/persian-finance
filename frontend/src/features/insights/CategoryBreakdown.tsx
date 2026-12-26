import { useTranslation } from "react-i18next";
import { useAuth } from "../../auth/useAuth";
import { useSummary } from "../summary/useSummary";
import SpendingDonut from "../summary/SpendingDonut";
import { formatMoney } from "../../lib/currency";
import { toPersianDigits } from "../../lib/dates";
import { computeCategoryShares } from "./computeCategoryShares";

interface Range {
  from: string;
  to: string;
}

interface CategoryBreakdownProps {
  range: Range;
}

/** Map a color_key to a Tailwind-friendly hex color. */
const COLOR_MAP: Record<string, string> = {
  red: "#ef4444",
  orange: "#f97316",
  yellow: "#eab308",
  green: "#22c55e",
  teal: "#14b8a6",
  blue: "#3b82f6",
  indigo: "#6366f1",
  purple: "#a855f7",
  pink: "#ec4899",
  gray: "#6b7280",
};

function sliceColor(colorKey: string, index: number): string {
  if (colorKey in COLOR_MAP) return COLOR_MAP[colorKey];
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

export default function CategoryBreakdown({ range }: CategoryBreakdownProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const currency = user?.currency ?? "IRR";

  const { summary, loading, error } = useSummary(range);

  if (loading) {
    return (
      <div className="flex flex-col gap-3 px-4 py-6">
        <p className="text-muted text-sm text-center">
          {t("insights.loading")}
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col gap-3 px-4 py-6">
        <p className="text-red-500 text-sm text-center">{error}</p>
      </div>
    );
  }

  const categories = summary?.by_category ?? [];
  const shares = computeCategoryShares(categories);

  if (shares.length === 0) {
    return (
      <div className="flex flex-col gap-3 px-4 py-6">
        <p className="text-muted text-sm text-center">{t("insights.empty")}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Donut chart */}
      <SpendingDonut categories={shares} />

      {/* Per-category rows */}
      <div className="glass rounded-3xl overflow-hidden">
        <div className="px-4 pt-4 pb-2">
          <h3 className="text-sm font-semibold text-foreground">
            {t("insights.breakdown_title")}
          </h3>
        </div>
        <ul>
          {shares.map((item, index) => {
            const color = sliceColor(item.color_key, index);
            const percentStr = toPersianDigits(item.percent.toFixed(1));
            return (
              <li
                key={item.category_id ?? `cat-${index}`}
                className="flex items-center gap-3 px-4 py-3 border-t border-border first:border-t-0"
              >
                {/* Color dot */}
                <span
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: color }}
                  aria-hidden="true"
                />

                {/* Category name */}
                <span className="flex-1 text-sm text-foreground font-medium">
                  {item.name}
                </span>

                {/* Amount */}
                <span className="text-sm text-muted ml-auto pl-3">
                  {formatMoney(item.amount, currency)}
                </span>

                {/* Share percentage */}
                <span
                  className="text-sm font-semibold text-accent w-14 text-left"
                  dir="ltr"
                >
                  {percentStr}٪
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
