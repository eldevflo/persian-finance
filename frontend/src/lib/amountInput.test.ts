import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { ChangeEvent } from "react";
import { groupAmount, useAmountInput } from "./amountInput";

describe("groupAmount", () => {
  it("groups integers in Persian digits (0-decimal currency)", () => {
    expect(groupAmount("1000000", 0)).toEqual({
      display: "۱٬۰۰۰٬۰۰۰",
      latin: "1000000",
    });
  });

  it("returns empty for empty input", () => {
    expect(groupAmount("", 0)).toEqual({ display: "", latin: "" });
  });

  it("normalizes Persian digits in the input", () => {
    expect(groupAmount("۱۲۳۴", 0)).toEqual({ display: "۱٬۲۳۴", latin: "1234" });
  });

  it("re-parses a pre-grouped / comma value", () => {
    expect(groupAmount("1,234", 0)).toEqual({ display: "۱٬۲۳۴", latin: "1234" });
    expect(groupAmount("۱٬۲۳۴", 0)).toEqual({ display: "۱٬۲۳۴", latin: "1234" });
  });

  it("drops the decimal for a 0-decimal currency", () => {
    expect(groupAmount("12.5", 0)).toEqual({ display: "۱۲", latin: "12" });
  });

  it("groups the integer part only and uses ٫ for decimals (2-decimal)", () => {
    expect(groupAmount("1234.56", 2)).toEqual({
      display: "۱٬۲۳۴٫۵۶",
      latin: "1234.56",
    });
  });

  it("clamps fractional digits to minorUnits", () => {
    expect(groupAmount("12.999", 2)).toEqual({ display: "۱۲٫۹۹", latin: "12.99" });
  });

  it("keeps only the first decimal point", () => {
    expect(groupAmount("12.3.4", 2)).toEqual({ display: "۱۲٫۳۴", latin: "12.34" });
  });

  it("preserves a trailing decimal separator while typing", () => {
    expect(groupAmount("12.", 2)).toEqual({ display: "۱۲٫", latin: "12." });
  });

  it("strips leading zeros but keeps a single zero", () => {
    expect(groupAmount("007", 0)).toEqual({ display: "۷", latin: "7" });
    expect(groupAmount("0", 0)).toEqual({ display: "۰", latin: "0" });
  });

  it("handles a lone decimal separator as zero-point", () => {
    expect(groupAmount(".", 2)).toEqual({ display: "۰٫", latin: "0." });
  });
});

describe("useAmountInput", () => {
  // Build a synthetic change event backed by a real input element whose
  // value is `raw`, the way the browser would deliver it.
  function changeEvent(raw: string): ChangeEvent<HTMLInputElement> {
    const el = document.createElement("input");
    el.value = raw;
    return { target: el } as unknown as ChangeEvent<HTMLInputElement>;
  }

  it("starts empty", () => {
    const { result } = renderHook(() => useAmountInput(0));
    expect(result.current.display).toBe("");
    expect(result.current.latin).toBe("");
  });

  it("formats on change and exposes the latin value", () => {
    const { result } = renderHook(() => useAmountInput(0));
    act(() => result.current.onChange(changeEvent("1000000")));
    expect(result.current.display).toBe("۱٬۰۰۰٬۰۰۰");
    expect(result.current.latin).toBe("1000000");
  });

  it("seeds the field from a latin value via setLatin", () => {
    const { result } = renderHook(() => useAmountInput(0));
    act(() => result.current.setLatin("1234"));
    expect(result.current.display).toBe("۱٬۲۳۴");
    expect(result.current.latin).toBe("1234");
  });

  it("clears the field when setLatin is given an empty string", () => {
    const { result } = renderHook(() => useAmountInput(0));
    act(() => result.current.setLatin("1234"));
    act(() => result.current.setLatin(""));
    expect(result.current.display).toBe("");
    expect(result.current.latin).toBe("");
  });
});
