import { useState } from "react";
import { useTranslation } from "react-i18next";
import RangePicker, { thisMonthRange } from "../features/insights/RangePicker";
import CategoryBreakdown from "../features/insights/CategoryBreakdown";
import { useSummary } from "../features/summary/useSummary";
import TrendBars from "../features/summary/TrendBars";

export default function Insights() {
  const { t } = useTranslation();
  const [range, setRange] = useState(thisMonthRange);

  const { summary } = useSummary(range);

  return (
    <div className="flex flex-col gap-4 pb-8 pt-4">
      <div className="px-4">
        <h2 className="text-2xl font-bold text-foreground">{t("insights.title")}</h2>
      </div>

      {/* Range picker */}
      <RangePicker value={range} onChange={setRange} />

      {/* Category breakdown with donut */}
      <CategoryBreakdown range={range} />

      {/* Trend bars for the range */}
      {summary && summary.by_day.length > 0 && (
        <TrendBars byDay={summary.by_day} />
      )}
    </div>
  );
}
