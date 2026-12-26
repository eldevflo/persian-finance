import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import type React from "react";
import DatePicker from "./DatePicker";

// framer-motion → plain elements (same approach as other component tests)
vi.mock("framer-motion", () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
  },
}));

// i18n → return the key, so assertions don't couple to fa.json wording
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe("DatePicker", () => {
  it("shows the placeholder when empty and opens the calendar on click", () => {
    render(<DatePicker value={null} onChange={() => {}} placeholder="انتخاب تاریخ" />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("انتخاب تاریخ"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("selecting a day emits the ISO date and closes the popover", () => {
    const onChange = vi.fn();
    render(<DatePicker value="2024-03-20" onChange={onChange} />);
    fireEvent.click(screen.getByText("چهارشنبه، ۱ فروردین ۱۴۰۳")); // open
    fireEvent.click(screen.getByRole("gridcell", { name: /^۱۵/ }));
    expect(onChange).toHaveBeenCalledWith("2024-04-03");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("clear button emits null and is hidden when clearable=false", () => {
    const onChange = vi.fn();
    const { rerender } = render(<DatePicker value="2024-03-20" onChange={onChange} />);
    fireEvent.click(screen.getByLabelText("datePicker.clear"));
    expect(onChange).toHaveBeenCalledWith(null);

    rerender(<DatePicker value="2024-03-20" onChange={onChange} clearable={false} />);
    expect(screen.queryByLabelText("datePicker.clear")).not.toBeInTheDocument();
  });

  it("closes on Escape", () => {
    render(<DatePicker value="2024-03-20" onChange={() => {}} />);
    fireEvent.click(screen.getByText("چهارشنبه، ۱ فروردین ۱۴۰۳"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders the open popover in a portal on document.body, not nested in the field wrapper", () => {
    // Nesting the popover inside the field traps it in ancestor stacking/overflow
    // contexts, so it paints under sibling cards and gets clipped at the viewport.
    const { container } = render(<DatePicker value="2024-03-20" onChange={() => {}} />);
    fireEvent.click(screen.getByText("چهارشنبه، ۱ فروردین ۱۴۰۳"));
    const dialog = screen.getByRole("dialog");
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.contains(dialog)).toBe(false);
    expect(document.body.contains(dialog)).toBe(true);
  });

  it("does not render a weekday in the field label when weekday=false", () => {
    render(<DatePicker value="2024-03-20" onChange={() => {}} weekday={false} />);
    expect(screen.getByText("۱ فروردین ۱۴۰۳")).toBeInTheDocument();
  });
});
