import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatJalaliLong } from "../lib/dates";
import { prefersReducedMotion } from "../motion/presets";
import { Calendar } from "./Calendar";

export interface DatePickerProps {
  /** Selected date as ISO "YYYY-MM-DD", or null when unset. */
  value: string | null;
  onChange: (iso: string | null) => void;
  placeholder?: string;
  /** Show a ✕ that clears the value. Defaults to true. */
  clearable?: boolean;
  /** Include the weekday in the field label. Defaults to true. */
  weekday?: boolean;
  min?: string;
  max?: string;
  disabled?: boolean;
  "data-testid"?: string;
}

/**
 * A field that opens a Jalali calendar in a popover. Speaks ISO
 * "YYYY-MM-DD" strings (or null) so it drops into the app's date flows.
 */
export default function DatePicker({
  value,
  onChange,
  placeholder,
  clearable = true,
  weekday = true,
  min,
  max,
  disabled = false,
  "data-testid": testId,
}: DatePickerProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const reduced = prefersReducedMotion();

  useEffect(() => {
    if (!open) return;
    function onDocMouseDown(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const label = value ? formatJalaliLong(value, { weekday }) : null;
  const placeholderText = placeholder ?? t("datePicker.placeholder");

  return (
    <div ref={rootRef} className="relative" dir="rtl">
      <button
        type="button"
        data-testid={testId}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 bg-background/60 border border-border rounded-2xl px-3 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent disabled:opacity-50"
      >
        <span className={`flex items-center gap-2 min-w-0 ${label ? "" : "text-muted"}`}>
          <CalendarDays className="w-4 h-4 shrink-0 text-muted" />
          <span className="truncate">{label ?? placeholderText}</span>
        </span>
        {clearable && value && (
          <span
            role="button"
            aria-label={t("datePicker.clear")}
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              onChange(null);
            }}
            className="shrink-0 rounded-md p-0.5 text-muted hover:text-foreground"
          >
            <X className="w-3.5 h-3.5" />
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            transition={reduced ? { duration: 0.1 } : { type: "spring", stiffness: 420, damping: 32 }}
            className="absolute z-50 mt-2 right-0 shadow-lg"
          >
            <Calendar
              value={value}
              min={min}
              max={max}
              onChange={(iso) => {
                onChange(iso);
                setOpen(false);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
