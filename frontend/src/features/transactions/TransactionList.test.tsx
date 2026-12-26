import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";

// ── Mocks ─────────────────────────────────────────────────────────────────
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

vi.mock("../../auth/useAuth", () => ({
  useAuth: () => ({
    user: { id: 1, email: "t@t.com", phone: null, display_name: "T", currency: "IRR", theme: "light" },
    loading: false,
    isAuthenticated: true,
    login: vi.fn(),
    register: vi.fn(),
    requestOtp: vi.fn(),
    verifyOtp: vi.fn(),
    logout: vi.fn(),
  }),
}));

const mockListTransactions = vi.fn();
const mockDeleteTransaction = vi.fn();
const mockListCategories = vi.fn();

vi.mock("../../api/transactions", () => ({
  listTransactions: (...args: unknown[]) => mockListTransactions(...args),
  deleteTransaction: (...args: unknown[]) => mockDeleteTransaction(...args),
  createTransaction: vi.fn(),
  updateTransaction: vi.fn(),
}));

vi.mock("../../api/categories", () => ({
  listCategories: (...args: unknown[]) => mockListCategories(...args),
}));

// ── Helpers ───────────────────────────────────────────────────────────────
import { groupByJalaliDate } from "./groupByJalaliDate";
import TransactionList from "./TransactionList";
import TransactionFilters from "./TransactionFilters";

const CAT = [
  { id: 10, user_id: 1, name: "غذا", image_key: "food", color_key: "green", kind: "expense" as const },
];

// Two transactions on two distinct Gregorian dates that map to two distinct Jalali dates
const TXN_A = {
  id: 1, user_id: 1, type: "expense" as const, amount: 50000,
  category_id: 10, occurred_on: "2026-01-01", note: null, created_at: "2026-01-01T00:00:00Z",
};
const TXN_B = {
  id: 2, user_id: 1, type: "income" as const, amount: 100000,
  category_id: null, occurred_on: "2026-01-05", note: "بونوس", created_at: "2026-01-05T00:00:00Z",
};

// ── Pure helper tests ─────────────────────────────────────────────────────
describe("groupByJalaliDate", () => {
  it("groups_items_by_jalali_date", () => {
    const groups = groupByJalaliDate([TXN_A, TXN_B]);
    // Two different dates → 2 groups
    expect(groups.length).toBe(2);
    // Each group has a label (non-empty string) and items array
    groups.forEach((g) => {
      expect(typeof g.label).toBe("string");
      expect(g.label.length).toBeGreaterThan(0);
      expect(Array.isArray(g.items)).toBe(true);
      expect(g.items.length).toBeGreaterThan(0);
    });
  });

  it("puts_same_day_items_in_one_group", () => {
    const TXN_C = { ...TXN_A, id: 3 }; // same occurred_on as TXN_A
    const groups = groupByJalaliDate([TXN_A, TXN_C]);
    expect(groups.length).toBe(1);
    expect(groups[0].items.length).toBe(2);
  });
});

// ── Component integration tests ───────────────────────────────────────────
describe("TransactionList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListCategories.mockResolvedValue(CAT);
  });

  it("groups_items_by_jalali_date", async () => {
    render(
      <TransactionList
        items={[TXN_A, TXN_B]}
        onDeleted={vi.fn()}
        onEdit={vi.fn()}
      />
    );

    // Wait for category resolution
    await waitFor(() => {
      // Two distinct date group headers should appear
      const headers = screen.getAllByRole("heading", { level: 3 });
      expect(headers.length).toBeGreaterThanOrEqual(2);
    });
  });

  it("shows_category_name_for_known_category", async () => {
    render(
      <TransactionList
        items={[TXN_A]}
        onDeleted={vi.fn()}
        onEdit={vi.fn()}
        categories={CAT}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("غذا")).toBeInTheDocument();
    });
  });

  it("calls_onDeleted_after_delete", async () => {
    mockDeleteTransaction.mockResolvedValue(undefined);
    const onDeleted = vi.fn();

    render(
      <TransactionList
        items={[TXN_A]}
        onDeleted={onDeleted}
        onEdit={vi.fn()}
        categories={CAT}
      />
    );

    await waitFor(() => {
      const deleteBtn = screen.getByTestId(`delete-txn-${TXN_A.id}`);
      fireEvent.click(deleteBtn);
    });

    await waitFor(() => {
      expect(mockDeleteTransaction).toHaveBeenCalledWith(TXN_A.id);
      expect(onDeleted).toHaveBeenCalled();
    });
  });
});

// ── Filter tests ──────────────────────────────────────────────────────────
describe("TransactionFilters + applying_category_filter_refetches_with_param", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListCategories.mockResolvedValue(CAT);
    mockListTransactions.mockResolvedValue({ items: [], total: 0 });
  });

  it("applying_category_filter_refetches_with_param", async () => {
    const onFilterChange = vi.fn();

    render(
      <TransactionFilters
        categories={CAT}
        filters={{}}
        onFilterChange={onFilterChange}
      />
    );

    // Open the category combobox and pick "غذا" (id 10)
    const categorySelect = screen.getByTestId("filter-category");
    fireEvent.focus(categorySelect);
    fireEvent.mouseDown(screen.getByText("غذا"));

    await waitFor(() => {
      expect(onFilterChange).toHaveBeenCalledWith(
        expect.objectContaining({ category_id: 10 })
      );
    });
  });
});
