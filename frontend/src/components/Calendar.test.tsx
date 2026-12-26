import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { Calendar } from "./Calendar";

describe("Calendar", () => {
  it("renders the Jalali month of the given value with the correct day count", () => {
    // 2024-03-20 = Farvardin 1, 1403 (31 days)
    render(<Calendar value="2024-03-20" onChange={() => {}} />);
    expect(screen.getByText("فروردین ۱۴۰۳")).toBeInTheDocument();
    expect(screen.getByRole("gridcell", { name: /۳۱/ })).toBeInTheDocument();
  });

  it("emits the ISO date when a day is clicked", () => {
    const onChange = vi.fn();
    render(<Calendar value="2024-03-20" onChange={onChange} />);
    fireEvent.click(screen.getByRole("gridcell", { name: /^۱۵/ }));
    expect(onChange).toHaveBeenCalledWith("2024-04-03"); // Farvardin 15, 1403
  });

  it("wraps across the year boundary when paging backwards", () => {
    render(<Calendar value="2024-03-20" onChange={() => {}} />); // Farvardin 1403
    fireEvent.click(screen.getByLabelText("ماه قبل"));
    expect(screen.getByText("اسفند ۱۴۰۲")).toBeInTheDocument();
  });

  it("disables days before min but keeps the boundary day enabled", () => {
    // min 2024-03-25 = Farvardin 6, 1403
    render(<Calendar value="2024-03-20" min="2024-03-25" onChange={() => {}} />);
    expect(screen.getByRole("gridcell", { name: /^۱ / })).toBeDisabled();
    expect(screen.getByRole("gridcell", { name: /^۶ / })).not.toBeDisabled();
  });
});
