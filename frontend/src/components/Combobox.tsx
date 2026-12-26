import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

export interface ComboboxOption {
  value: string;
  label: string;
}

export interface ComboboxProps {
  options: ComboboxOption[];
  /** Selected option's `value` (controlled). */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  emptyText?: string;
  className?: string;
  id?: string;
  /** Hidden input carrying the picked value, for a plain <form>. */
  name?: string;
  disabled?: boolean;
  /** Only values from `options`: on blur, free text snaps to a match or reverts. */
  strict?: boolean;
  "data-testid"?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

const GAP = 4;
const MAX_PANEL_H = 240; // matches max-h-60 on the list

/**
 * Arabic ي/ك, alef variants, ZWNJ and whitespace don't break a match:
 * «علي اباد» finds «علی‌آباد».
 */
function fold(s: string) {
  return s
    .replace(/ي/g, "ی")
    .replace(/ى/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[آأإ]/g, "ا")
    .replace(/[\s‌]+/g, "");
}

/**
 * کمبوباکس — a searchable select. Typing filters by prefix first, then by
 * substring; arrow keys move, Enter picks, Escape closes. Options carry a
 * `value` distinct from their display `label`, and `onChange` emits the value.
 *
 * The listbox is portaled to document.body with fixed, trigger-aligned
 * positioning so it is never clipped by an ancestor's overflow or painted
 * under a sibling stacking context (same pattern as DatePicker).
 */
export function Combobox({
  options,
  value,
  onChange,
  placeholder = "جست‌وجو…",
  emptyText = "چیزی پیدا نشد",
  className,
  id,
  name,
  disabled,
  strict,
  "data-testid": testId,
  ...aria
}: ComboboxProps) {
  const selectedLabel = useMemo(
    () => options.find((o) => o.value === value)?.label ?? "",
    [options, value],
  );

  const [query, setQuery] = useState(selectedLabel);
  const [prevValue, setPrevValue] = useState(value);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [pos, setPos] = useState<{ top: number; left: number; width: number }>({
    top: -9999,
    left: -9999,
    width: 0,
  });
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // The parent changed the value (reset, dependent field): reflect its label.
  if (value !== prevValue) {
    setPrevValue(value);
    setQuery(selectedLabel);
  }

  const q = query.trim();
  const filtered = useMemo(() => {
    const f = fold(q);
    // Nothing typed, or the field still shows the selected label → show all.
    if (!f || query === selectedLabel) return options;
    const starts = options.filter((o) => fold(o.label).startsWith(f));
    const contains = options.filter(
      (o) => !fold(o.label).startsWith(f) && fold(o.label).includes(f),
    );
    return [...starts, ...contains];
  }, [options, q, query, selectedLabel]);

  // Position the portaled listbox under the trigger, clamped to the viewport.
  useLayoutEffect(() => {
    if (!open) return;
    function place() {
      const el = root.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      let top = r.bottom + GAP;
      if (top + MAX_PANEL_H > vh && r.top - GAP - MAX_PANEL_H >= 0) {
        top = r.top - GAP - MAX_PANEL_H;
      }
      setPos({ top, left: r.left, width: r.width });
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  // Keep the keyboard-active option in view.
  useEffect(() => {
    if (!open) return;
    const active = listRef.current?.querySelector(`[data-index="${index}"]`);
    active?.scrollIntoView?.({ block: "nearest" });
  }, [open, index]);

  function pick(o: ComboboxOption) {
    setQuery(o.label);
    onChange(o.value);
    setOpen(false);
  }

  function commit() {
    setOpen(false);
    if (!strict || query === selectedLabel) return;
    const f = fold(query.trim());
    const exact = f ? options.find((o) => fold(o.label) === f) : undefined;
    if (exact) pick(exact);
    else if (!f && value) onChange("");
    else setQuery(selectedLabel);
  }

  return (
    <div ref={root} className={`relative ${className ?? ""}`} dir="rtl">
      <div
        className={`flex h-10 w-full items-center rounded-xl border bg-background/60 pe-2 ps-3 transition-colors focus-within:ring-2 focus-within:ring-accent ${
          aria["aria-invalid"] ? "border-negative/60" : "border-border"
        } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
      >
        <input
          id={id}
          data-testid={testId}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          {...aria}
          disabled={disabled}
          autoComplete="off"
          value={query}
          placeholder={placeholder}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setIndex(0);
          }}
          onFocus={(e) => {
            setOpen(true);
            if (query === selectedLabel) e.currentTarget.select();
          }}
          onBlur={() => setTimeout(commit, 120)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setIndex((i) => Math.min(filtered.length - 1, i + 1));
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setIndex((i) => Math.max(0, i - 1));
            }
            if (e.key === "Enter" && open && filtered[index]) {
              e.preventDefault();
              pick(filtered[index]);
            }
            if (e.key === "Escape") setOpen(false);
          }}
          className="h-full min-w-0 flex-1 bg-transparent pe-1 text-sm text-foreground outline-none placeholder:text-muted disabled:cursor-not-allowed"
        />
        <ChevronDown
          className={`size-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
        />
      </div>
      {name && <input type="hidden" name={name} value={value} />}

      {open &&
        createPortal(
          <ul
            id={listId}
            ref={listRef}
            role="listbox"
            dir="rtl"
            style={{
              position: "fixed",
              top: pos.top,
              left: pos.left,
              width: pos.width,
            }}
            className="z-[60] max-h-60 overflow-auto rounded-xl border border-border bg-card p-1 text-sm shadow-lg"
          >
            {filtered.length === 0 && (
              <li className="px-2.5 py-2 text-muted">{emptyText}</li>
            )}
            {filtered.map((o, i) => (
              <li
                key={o.value}
                role="option"
                data-index={i}
                aria-selected={o.value === value}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(o);
                }}
                onMouseEnter={() => setIndex(i)}
                className={`flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-foreground ${
                  i === index ? "bg-accent/15" : ""
                }`}
              >
                <span>{o.label}</span>
                {o.value === value && <Check className="size-3.5 shrink-0 text-accent" />}
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </div>
  );
}
