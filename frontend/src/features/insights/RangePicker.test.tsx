import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import type React from "react";

vi.mock("framer-motion", () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
  },
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

import RangePicker from "./RangePicker";
import { toJalaliParts, jalaliToISO, todayISO } from "../../lib/dates";

describe("RangePicker custom range", () => {
  it("keeps Apply disabled until both dates are chosen, then emits the range", () => {
    const onChange = vi.fn();
    render(<RangePicker value={{ from: "", to: "" }} onChange={onChange} />);

    fireEvent.click(screen.getByTestId("preset-custom"));
    expect(screen.getByTestId("apply-custom")).toBeDisabled();

    // Pick day 1 of the current Jalali month in both pickers
    fireEvent.click(screen.getByTestId("custom-from"));
    fireEvent.click(screen.getByRole("gridcell", { name: /^۱ / }));
    fireEvent.click(screen.getByTestId("custom-to"));
    fireEvent.click(screen.getByRole("gridcell", { name: /^۱ / }));

    const { jy, jm } = toJalaliParts(todayISO());
    const iso = jalaliToISO(jy, jm, 1);

    const apply = screen.getByTestId("apply-custom");
    expect(apply).not.toBeDisabled();
    fireEvent.click(apply);
    expect(onChange).toHaveBeenCalledWith({ from: iso, to: iso });
  });
});
