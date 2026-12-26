import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  JALALI_MONTH_NAMES,
  JALALI_WEEKDAYS_SHORT,
  toPersianDigits,
  toJalaliParts,
  jalaliToISO,
  jalaliMonthLength,
  jalaliWeekdayIndex,
  todayISO,
} from "../lib/dates";

export interface CalendarProps {
  /** Selected date as ISO "YYYY-MM-DD", or null when nothing is selected. */
  value: string | null;
  onChange: (iso: string) => void;
  /** Earliest selectable date (ISO). Earlier days are disabled. */
  min?: string;
  /** Latest selectable date (ISO). Later days are disabled. */
  max?: string;
  /** Dim Fridays (the weekend in Iran). Defaults to true. */
  markWeekend?: boolean;
  className?: string;
}

/**
 * Jalali (Persian) month-grid calendar. Weeks start on Saturday and end on
 * Friday; all dates cross the boundary as ISO "YYYY-MM-DD" strings.
 */
export function Calendar({
  value,
  onChange,
  min,
  max,
  markWeekend = true,
  className = "",
}: CalendarProps) {
  const today = useMemo(() => todayISO(), []);
  const seed = value ?? today;
  const seedParts = toJalaliParts(seed);
  const [view, setView] = useState({ jy: seedParts.jy, jm: seedParts.jm });

  const monthLen = jalaliMonthLength(view.jy, view.jm);
  const firstISO = jalaliToISO(view.jy, view.jm, 1);
  const offset = jalaliWeekdayIndex(firstISO); // Saturday=0 leading blanks
  const cells: (number | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: monthLen }, (_, i) => i + 1),
  ];

  function move(delta: number) {
    setView((v) => {
      let jm = v.jm + delta;
      let jy = v.jy;
      if (jm < 1) {
        jm = 12;
        jy -= 1;
      } else if (jm > 12) {
        jm = 1;
        jy += 1;
      }
      return { jy, jm };
    });
  }

  const monthName = JALALI_MONTH_NAMES[view.jm - 1];

  return (
    <div
      dir="rtl"
      className={`glass rounded-2xl p-3 w-[17rem] text-foreground ${className}`}
    >
      {/* Header: month + year, with RTL navigation */}
      <div className="flex items-center justify-between px-1 pb-2">
        <span className="text-sm font-semibold">
          {monthName} {toPersianDigits(String(view.jy))}
        </span>
        <div className="flex gap-1">
          <button
            type="button"
            aria-label="ماه قبل"
            onClick={() => move(-1)}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-muted hover:bg-background/60 hover:text-foreground transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="ماه بعد"
            onClick={() => move(1)}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-muted hover:bg-background/60 hover:text-foreground transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Weekday header row + day grid */}
      <div className="grid grid-cols-7 gap-0.5 text-center">
        {JALALI_WEEKDAYS_SHORT.map((d, i) => (
          <span key={`h${i}`} aria-hidden className="py-1 text-[11px] text-muted/80">
            {d}
          </span>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <span key={`e${i}`} className="h-9" />;
          const iso = jalaliToISO(view.jy, view.jm, d);
          const isSelected = value === iso;
          const isToday = today === iso;
          const isFriday = i % 7 === 6;
          const disabled = (min != null && iso < min) || (max != null && iso > max);
          return (
            <button
              key={`d${d}`}
              type="button"
              role="gridcell"
              aria-selected={isSelected}
              aria-label={`${toPersianDigits(String(d))} ${monthName}`}
              disabled={disabled}
              onClick={() => onChange(iso)}
              className={[
                "h-9 flex items-center justify-center rounded-xl text-sm tabular-nums transition-colors",
                isSelected
                  ? "aurora text-white font-semibold"
                  : isToday
                    ? "ring-1 ring-inset ring-accent/40"
                    : "",
                !isSelected && markWeekend && isFriday ? "text-muted/50" : "",
                disabled
                  ? "opacity-30 cursor-not-allowed"
                  : !isSelected
                    ? "hover:bg-background/60"
                    : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              {toPersianDigits(String(d))}
            </button>
          );
        })}
      </div>
    </div>
  );
}
