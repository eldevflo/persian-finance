import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";

// ── Mock framer-motion so AnimatePresence / motion.div render immediately ──
vi.mock("framer-motion", () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
  },
}));

// ── Mock useAuth ──
vi.mock("../../auth/useAuth", () => ({
  useAuth: () => ({
    user: {
      id: "u1",
      email: "test@test.com",
      phone: null,
      display_name: "Test",
      currency: "USD",
      theme: "light",
    },
    loading: false,
    isAuthenticated: true,
    login: vi.fn(),
    register: vi.fn(),
    requestOtp: vi.fn(),
    verifyOtp: vi.fn(),
    logout: vi.fn(),
  }),
}));

// ── Mock react-i18next ──
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

// ── Mock API modules ──
const mockCreateTransaction = vi.fn();
const mockListCategories = vi.fn();

vi.mock("../../api/transactions", () => ({
  createTransaction: (...args: unknown[]) => mockCreateTransaction(...args),
}));

vi.mock("../../api/categories", () => ({
  listCategories: (...args: unknown[]) => mockListCategories(...args),
}));

import AddTransactionSheet from "./AddTransactionSheet";

const MOCK_CATEGORIES = [
  { id: "cat-1", user_id: "u1", name: "غذا", image_key: "food", color_key: "green", kind: "expense" as const },
  { id: "cat-2", user_id: "u1", name: "حقوق", image_key: "salary", color_key: "blue", kind: "income" as const },
];

describe("AddTransactionSheet", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListCategories.mockResolvedValue(MOCK_CATEGORIES);
    mockCreateTransaction.mockResolvedValue({
      id: "txn-1",
      user_id: "u1",
      type: "expense",
      amount: 1250,
      category_id: "cat-1",
      occurred_on: "2026-12-25",
      note: null,
      created_at: "2026-12-25T00:00:00Z",
    });
  });

  it("submits_minor_unit_amount_and_selected_category", async () => {
    const onClose = vi.fn();
    const onCreated = vi.fn();

    render(
      <AddTransactionSheet open={true} onClose={onClose} onCreated={onCreated} />
    );

    // Wait for categories to load
    await waitFor(() => {
      expect(screen.getByTestId("amount-input")).toBeInTheDocument();
    });

    // Enter amount "12.50" (USD → 1250 minor units)
    const amountInput = screen.getByTestId("amount-input");
    fireEvent.change(amountInput, { target: { value: "12.50" } });

    // The default toggle is "expense" — pick the expense category "غذا"
    await waitFor(() => {
      expect(screen.getByTestId("category-cat-1")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByTestId("category-cat-1"));

    // Click save
    const saveBtn = screen.getByTestId("save-btn");
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(mockCreateTransaction).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 1250,
          category_id: "cat-1",
          type: "expense",
        })
      );
    });

    expect(onCreated).toHaveBeenCalled();
  });

  it("blocks_zero_or_negative_amount", async () => {
    const onClose = vi.fn();

    render(
      <AddTransactionSheet open={true} onClose={onClose} />
    );

    await waitFor(() => {
      expect(screen.getByTestId("amount-input")).toBeInTheDocument();
    });

    // Leave amount empty / zero
    const amountInput = screen.getByTestId("amount-input");
    fireEvent.change(amountInput, { target: { value: "0" } });

    const saveBtn = screen.getByTestId("save-btn");

    // Save button should be disabled
    expect(saveBtn).toBeDisabled();

    // Clicking disabled button should NOT call API
    fireEvent.click(saveBtn);
    expect(mockCreateTransaction).not.toHaveBeenCalled();
  });
});
