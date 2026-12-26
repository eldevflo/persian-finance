import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import type React from "react";
import type { CategoryOut, ListTransactionsQuery } from "../../api/types";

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

import TransactionFilters from "./TransactionFilters";
import { toJalaliParts, jalaliToISO, todayISO } from "../../lib/dates";

const CATEGORIES: CategoryOut[] = [
  { id: 1, user_id: 1, name: "غذا", image_key: "food", color_key: "green", kind: "expense" },
];

describe("TransactionFilters", () => {
  it("sets the `from` key when a day is picked and removes it when cleared", () => {
    const onFilterChange = vi.fn();
    const filters: ListTransactionsQuery = {};
    render(
      <TransactionFilters
        categories={CATEGORIES}
        filters={filters}
        onFilterChange={onFilterChange}
      />,
    );

    // Open the "from" picker and select day 1 of the current Jalali month
    fireEvent.click(screen.getByTestId("filter-from"));
    fireEvent.click(screen.getByRole("gridcell", { name: /^۱ / }));

    const { jy, jm } = toJalaliParts(todayISO());
    const expectedISO = jalaliToISO(jy, jm, 1);
    expect(onFilterChange).toHaveBeenCalledWith({ from: expectedISO });
  });

  it("deletes the `from` key when the picker is cleared", () => {
    const onFilterChange = vi.fn();
    const filters: ListTransactionsQuery = { from: "2024-03-20" };
    render(
      <TransactionFilters
        categories={CATEGORIES}
        filters={filters}
        onFilterChange={onFilterChange}
      />,
    );

    fireEvent.click(screen.getByLabelText("datePicker.clear")); // first clear is "from"
    expect(onFilterChange).toHaveBeenCalledWith({});
  });
});
