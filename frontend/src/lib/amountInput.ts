/**
 * Live-grouping helpers for amount-entry fields.
 *
 * The app's amount inputs show a running, grouped Persian-digit value as the
 * user types (e.g. typing `1000000` shows `۱٬۰۰۰٬۰۰۰`). `groupAmount` is the
 * pure formatter behind that; `useAmountInput` wires it to a controlled input
 * with caret restoration.
 *
 * Separators match `Intl.NumberFormat("fa-IR")` (used by `formatMoney`):
 * thousands `٬` (U+066C), decimal `٫` (U+066B).
 */

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { ChangeEvent, RefObject } from "react";

const PERSIAN_ZERO = "۰".charCodeAt(0);
const THOUSANDS_SEP = "٬";
const DECIMAL_SEP = "٫";

/** Convert a string of Persian digits to Latin digits. */
function normalizeDigits(input: string): string {
  return input.replace(/[۰-۹]/g, (ch) =>
    String(ch.charCodeAt(0) - PERSIAN_ZERO),
  );
}

/** Convert a Latin-digit string to Persian digits. */
function toPersian(latinDigits: string): string {
  return latinDigits.replace(/[0-9]/g, (ch) =>
    String.fromCharCode(PERSIAN_ZERO + (ch.charCodeAt(0) - "0".charCodeAt(0))),
  );
}

/** Group a run of Latin digits in threes from the right. */
function groupInteger(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, THOUSANDS_SEP);
}

export interface GroupedAmount {
  /** Persian-digit grouped string for display in the field. */
  display: string;
  /** Plain Latin numeric string for validation / `toMinor`. */
  latin: string;
}

/**
 * Turn raw field text into a grouped Persian display string plus a plain-Latin
 * value.
 *
 * - `minorUnits === 0` (IRR/TOMAN): no decimal; any `.` and fraction dropped.
 * - `minorUnits > 0` (CAD/USD): the first `.` is kept, fraction clamped to
 *   `minorUnits` digits; a trailing `.` the user just typed is preserved.
 */
export function groupAmount(input: string, minorUnits: number): GroupedAmount {
  // Normalize Persian digits, then keep only digits and `.`.
  const cleaned = normalizeDigits(input).replace(/[^0-9.]/g, "");

  if (cleaned === "") {
    return { display: "", latin: "" };
  }

  // Split on the first `.`; everything after a second `.` is discarded.
  const firstDot = cleaned.indexOf(".");
  const hasDot = minorUnits > 0 && firstDot !== -1;

  let intDigits = firstDot === -1 ? cleaned : cleaned.slice(0, firstDot);
  const fracDigits = hasDot
    ? cleaned.slice(firstDot + 1).replace(/\./g, "").slice(0, minorUnits)
    : "";

  // Strip leading zeros, keeping a single zero (or zero before a decimal).
  intDigits = intDigits.replace(/^0+(?=\d)/, "");
  if (intDigits === "") intDigits = "0";

  const latin = intDigits + (hasDot ? "." + fracDigits : "");

  // When hasDot but fracDigits is empty (a just-typed trailing `.`), the
  // display ends with the decimal separator so entry can continue.
  const display =
    toPersian(groupInteger(intDigits)) +
    (hasDot ? DECIMAL_SEP + toPersian(fracDigits) : "");

  return { display, latin };
}

/** Count digit characters (Latin or Persian) in the first `upto` chars. */
function countDigits(str: string, upto: number): number {
  let n = 0;
  for (let i = 0; i < upto && i < str.length; i++) {
    if (/[0-9۰-۹]/.test(str[i])) n++;
  }
  return n;
}

/** Index just after the `n`-th digit character in `str`. */
function caretAfterDigits(str: string, n: number): number {
  if (n <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < str.length; i++) {
    if (/[0-9۰-۹]/.test(str[i])) {
      seen++;
      if (seen === n) return i + 1;
    }
  }
  return str.length;
}

export interface AmountInput {
  /** Controlled `value` for the input (grouped Persian display). */
  display: string;
  /** Plain Latin numeric string for validation / `toMinor`. */
  latin: string;
  /** Attach to the input so the caret can be restored after grouping. */
  ref: RefObject<HTMLInputElement | null>;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  /** Seed the field from a known Latin value (edit mode / reset; "" clears). */
  setLatin: (value: string) => void;
}

/**
 * Controlled amount-entry state: live grouping via `groupAmount`, with the
 * caret restored to the same digit offset after each reformat so mid-number
 * edits don't jump to the end.
 */
export function useAmountInput(minorUnits: number): AmountInput {
  const ref = useRef<HTMLInputElement | null>(null);
  const [state, setState] = useState<GroupedAmount>({ display: "", latin: "" });
  // Desired caret as a digit count; null means "leave it alone".
  const caretDigits = useRef<number | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el && caretDigits.current !== null) {
      const pos = caretAfterDigits(el.value, caretDigits.current);
      el.setSelectionRange(pos, pos);
      caretDigits.current = null;
    }
  });

  const onChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value;
      const selStart = e.target.selectionStart ?? raw.length;
      caretDigits.current = countDigits(raw, selStart);
      setState(groupAmount(raw, minorUnits));
    },
    [minorUnits],
  );

  const setLatin = useCallback(
    (value: string) => {
      caretDigits.current = null;
      setState(groupAmount(value, minorUnits));
    },
    [minorUnits],
  );

  return { display: state.display, latin: state.latin, ref, onChange, setLatin };
}
