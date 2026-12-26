import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toJalaali, toGregorian, jalaaliMonthLength } from "jalaali-js";
import { toPersianDigits } from "../../lib/dates";
import DatePicker from "../../components/DatePicker";

interface DateRange {
  from: string;
  to: string;
}

interface RangePickerProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
}

/** Zero-pad to 2 digits. */
function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Format a Gregorian date as ISO string "YYYY-MM-DD". */
function toISO(gy: number, gm: number, gd: number): string {
  return `${gy}-${pad2(gm)}-${pad2(gd)}`;
}

/** Compute the Gregorian ISO range for a given Jalali year+month. */
function jalaliMonthRange(jy: number, jm: number): DateRange {
  const start = toGregorian(jy, jm, 1);
  const monthLen = jalaaliMonthLength(jy, jm);
  const end = toGregorian(jy, jm, monthLen);
  return {
    from: toISO(start.gy, start.gm, start.gd),
    to: toISO(end.gy, end.gm, end.gd),
  };
}

/** Get today's date as Jalali year/month/day. */
function todayJalali(): { jy: number; jm: number; jd: number } {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  return toJalaali(year, month, day);
}

/** Get the "this month" range as Gregorian ISO dates. */
export function thisMonthRange(): DateRange {
  const { jy, jm } = todayJalali();
  return jalaliMonthRange(jy, jm);
}

/** Get the "last month" range as Gregorian ISO dates. */
export function lastMonthRange(): DateRange {
  const { jy, jm } = todayJalali();
  const prevJm = jm === 1 ? 12 : jm - 1;
  const prevJy = jm === 1 ? jy - 1 : jy;
  return jalaliMonthRange(prevJy, prevJm);
}

type Preset = "this_month" | "last_month" | "custom";

export default function RangePicker({ value, onChange }: RangePickerProps) {
  const { t } = useTranslation();
  const [preset, setPreset] = useState<Preset>("this_month");
  const [customFrom, setCustomFrom] = useState(value.from);
  const [customTo, setCustomTo] = useState(value.to);

  function selectPreset(p: Preset) {
    setPreset(p);
    if (p === "this_month") {
      onChange(thisMonthRange());
    } else if (p === "last_month") {
      onChange(lastMonthRange());
    }
    // For "custom", user manually picks dates
  }

  function applyCustom() {
    if (customFrom && customTo && customFrom <= customTo) {
      onChange({ from: customFrom, to: customTo });
    }
  }

  // Build a label for the current selected Jalali range
  const { jy, jm } = todayJalali();
  const thisLabel = toPersianDigits(`${jy}/${pad2(jm)}`);
  const prevJm = jm === 1 ? 12 : jm - 1;
  const prevJy = jm === 1 ? jy - 1 : jy;
  const lastLabel = toPersianDigits(`${prevJy}/${pad2(prevJm)}`);

  return (
    <div className="glass rounded-3xl p-4 flex flex-col gap-3">
      <h3 className="text-sm font-semibold text-foreground">
        {t("insights.range_label")}
      </h3>

      {/* Preset buttons */}
      <div className="flex gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => selectPreset("this_month")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
            preset === "this_month"
              ? "aurora text-white"
              : "bg-background/60 text-foreground border border-border"
          }`}
          data-testid="preset-this-month"
        >
          {t("insights.this_month")} ({thisLabel})
        </button>

        <button
          type="button"
          onClick={() => selectPreset("last_month")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
            preset === "last_month"
              ? "aurora text-white"
              : "bg-background/60 text-foreground border border-border"
          }`}
          data-testid="preset-last-month"
        >
          {t("insights.last_month")} ({lastLabel})
        </button>

        <button
          type="button"
          onClick={() => selectPreset("custom")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
            preset === "custom"
              ? "aurora text-white"
              : "bg-background/60 text-foreground border border-border"
          }`}
          data-testid="preset-custom"
        >
          {t("insights.custom_range")}
        </button>
      </div>

      {/* Custom range inputs */}
      {preset === "custom" && (
        <div className="flex flex-col gap-2 mt-1">
          <div className="flex gap-2 items-center">
            <span className="text-xs text-muted w-16 text-right">
              {t("insights.from_date")}
            </span>
            <div className="flex-1">
              <DatePicker
                value={customFrom || null}
                onChange={(iso) => setCustomFrom(iso ?? "")}
                max={customTo || undefined}
                data-testid="custom-from"
              />
            </div>
          </div>
          <div className="flex gap-2 items-center">
            <span className="text-xs text-muted w-16 text-right">
              {t("insights.to_date")}
            </span>
            <div className="flex-1">
              <DatePicker
                value={customTo || null}
                onChange={(iso) => setCustomTo(iso ?? "")}
                min={customFrom || undefined}
                data-testid="custom-to"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={applyCustom}
            disabled={!customFrom || !customTo || customFrom > customTo}
            className="aurora glow mt-1 w-full py-2 rounded-xl text-white text-sm font-medium disabled:opacity-50"
            data-testid="apply-custom"
          >
            {t("insights.apply")}
          </button>
        </div>
      )}
    </div>
  );
}
