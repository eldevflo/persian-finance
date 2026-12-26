import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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

const PANEL_W = 272; // ≈ Calendar's w-[17rem]
const PANEL_H = 340; // approximate height for flip/clamp decisions
const GAP = 8;

/**
 * A field that opens a Jalali calendar in a popover. Speaks ISO
 * "YYYY-MM-DD" strings (or null) so it drops into the app's date flows.
 *
 * The popover is portaled to document.body with fixed, viewport-clamped
 * positioning so it is never clipped by an ancestor's overflow and never
 * painted under sibling stacking contexts.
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
  const [pos, setPos] = useState<{ top: number; left: number }>({
    top: -9999,
    left: -9999,
  });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const reduced = prefersReducedMotion();

  // Compute fixed position from the trigger, clamped to the viewport.
  useLayoutEffect(() => {
    if (!open) return;
    function place() {
      const el = buttonRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // Align right edges (RTL), then clamp horizontally inside the viewport.
      let left = r.right - PANEL_W;
      left = Math.max(GAP, Math.min(left, vw - PANEL_W - GAP));
      // Open below; flip above when there isn't room and above has room.
      let top = r.bottom + GAP;
      if (top + PANEL_H > vh && r.top - GAP - PANEL_H >= 0) {
        top = r.top - GAP - PANEL_H;
      }
      setPos({ top, left });
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onDocMouseDown(e: MouseEvent) {
      const target = e.target as Node;
      const inField = buttonRef.current?.parentElement?.contains(target);
      const inPanel = panelRef.current?.contains(target);
      if (!inField && !inPanel) setOpen(false);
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
    <div className="relative" dir="rtl">
      <button
        ref={buttonRef}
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

      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              ref={panelRef}
              role="dialog"
              dir="rtl"
              style={{ position: "fixed", top: pos.top, left: pos.left, width: PANEL_W }}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
              transition={reduced ? { duration: 0.1 } : { type: "spring", stiffness: 420, damping: 32 }}
              className="z-[60] shadow-lg"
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
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
}
