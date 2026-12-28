import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";

// ── Mock framer-motion so AnimatePresence / motion.div/img render immediately ──
vi.mock("framer-motion", () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
    img: (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img {...props} />,
  },
}));

// ── Mock useAuth ──
vi.mock("../../auth/useAuth", () => ({
  useAuth: () => ({
    user: {
      id: 1,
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
const mockUpdateTransaction = vi.fn();
const mockListCategories = vi.fn();

vi.mock("../../api/transactions", () => ({
  createTransaction: (...args: unknown[]) => mockCreateTransaction(...args),
  updateTransaction: (...args: unknown[]) => mockUpdateTransaction(...args),
}));

vi.mock("../../api/categories", () => ({
  listCategories: (...args: unknown[]) => mockListCategories(...args),
}));

import AddTransactionSheet from "./AddTransactionSheet";
import { toJalaliParts, jalaliToISO, todayISO } from "../../lib/dates";

const MOCK_CATEGORIES = [
  { id: 1, user_id: 1, name: "غذا", image_key: "food", color_key: "green", kind: "expense" as const },
  { id: 2, user_id: 1, name: "حقوق", image_key: "salary", color_key: "blue", kind: "income" as const },
];

describe("AddTransactionSheet", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListCategories.mockResolvedValue(MOCK_CATEGORIES);
    mockCreateTransaction.mockResolvedValue({
      id: 1,
      user_id: 1,
      type: "expense",
      amount: 1250,
      category_id: 1,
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
      expect(screen.getByTestId("category-1")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByTestId("category-1"));

    // Click save
    const saveBtn = screen.getByTestId("save-btn");
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(mockCreateTransaction).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 1250,
          category_id: 1,
          type: "expense",
        })
      );
    });

    expect(onCreated).toHaveBeenCalled();
  });

  it("groups thousands with Persian digits as the amount is typed", async () => {
    render(<AddTransactionSheet open={true} onClose={vi.fn()} onCreated={vi.fn()} />);
    await waitFor(() => expect(screen.getByTestId("amount-input")).toBeInTheDocument());
    const amountInput = screen.getByTestId("amount-input") as HTMLInputElement;
    fireEvent.change(amountInput, { target: { value: "1000000" } });
    expect(amountInput.value).toBe("۱٬۰۰۰٬۰۰۰");
  });

  it("shows the Farsi currency label under the amount, not the Latin code", async () => {
    render(<AddTransactionSheet open={true} onClose={vi.fn()} onCreated={vi.fn()} />);
    await waitFor(() => expect(screen.getByTestId("amount-input")).toBeInTheDocument());
    // Mock user currency is USD → Farsi label "دلار"
    expect(screen.getByText("دلار")).toBeInTheDocument();
    expect(screen.queryByText("USD")).not.toBeInTheDocument();
  });

  it("picks occurred_on via the Jalali date picker", async () => {
    render(<AddTransactionSheet open={true} onClose={vi.fn()} onCreated={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByTestId("amount-input")).toBeInTheDocument();
    });
    fireEvent.change(screen.getByTestId("amount-input"), { target: { value: "5" } });

    // Open the date picker and select day 1 of the current Jalali month
    fireEvent.click(screen.getByTestId("date-input"));
    fireEvent.click(await screen.findByRole("gridcell", { name: /^۱ / }));

    fireEvent.click(screen.getByTestId("save-btn"));

    const { jy, jm } = toJalaliParts(todayISO());
    const expectedISO = jalaliToISO(jy, jm, 1);
    await waitFor(() => {
      expect(mockCreateTransaction).toHaveBeenCalledWith(
        expect.objectContaining({ occurred_on: expectedISO }),
      );
    });
  });

  it("portals the sheet to document.body so page stacking contexts can't bury it", async () => {
    // Rendered inside a page's stacking context (e.g. <main class="relative z-10">),
    // a non-portaled fixed sheet is trapped below the root-level bottom nav.
    const { container } = render(
      <div data-testid="host">
        <AddTransactionSheet open={true} onClose={vi.fn()} />
      </div>,
    );
    await waitFor(() => expect(screen.getByTestId("amount-input")).toBeInTheDocument());
    const dialog = screen.getByRole("dialog");
    const host = container.firstChild as HTMLElement;
    expect(host.contains(dialog)).toBe(false);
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

  it("shows expense mascot (overspent) in expense mode by default", async () => {
    render(<AddTransactionSheet open={true} onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByTestId("mascot-img")).toBeInTheDocument());
    const img = screen.getByTestId("mascot-img") as HTMLImageElement;
    expect(img.src).toContain("moneo-overspent");
  });

  it("swaps to goal-reached mascot when switching to income mode", async () => {
    render(<AddTransactionSheet open={true} onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByTestId("mascot-img")).toBeInTheDocument());
    fireEvent.click(screen.getByTestId("toggle-income"));
    const img = screen.getByTestId("mascot-img") as HTMLImageElement;
    expect(img.src).toContain("moneo-goal-reached");
  });

  it("edit_mode_prefills_and_calls_update", async () => {
    const onClose = vi.fn();
    const onCreated = vi.fn();

    const existingTxn = {
      id: 42,
      user_id: 1,
      type: "expense" as const,
      amount: 1250, // USD → 12.5 major units
      category_id: 1,
      occurred_on: "2026-12-20",
      note: "lunch",
      created_at: "2026-12-20T10:00:00Z",
    };

    const updatedTxn = { ...existingTxn, amount: 2000, note: "dinner" };
    mockUpdateTransaction.mockResolvedValue(updatedTxn);

    render(
      <AddTransactionSheet
        open={true}
        onClose={onClose}
        transaction={existingTxn}
        onCreated={onCreated}
      />
    );

    // Wait for form to render
    await waitFor(() => {
      expect(screen.getByTestId("amount-input")).toBeInTheDocument();
    });

    // Amount input should be pre-filled with the grouped Persian display
    // (12.5 major for 1250 USD minor → "۱۲٫۵")
    const amountInput = screen.getByTestId("amount-input") as HTMLInputElement;
    expect(amountInput.value).toBe("۱۲٫۵");

    // Note input should be pre-filled
    const noteInput = screen.getByTestId("note-input") as HTMLInputElement;
    expect(noteInput.value).toBe("lunch");

    // Change the amount to 20.00 (→ 2000 minor units)
    fireEvent.change(amountInput, { target: { value: "20.00" } });

    // Change the note
    fireEvent.change(noteInput, { target: { value: "dinner" } });

    // Click save
    const saveBtn = screen.getByTestId("save-btn");
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(mockUpdateTransaction).toHaveBeenCalledWith(
        42,
        expect.objectContaining({
          amount: 2000,
          type: "expense",
          occurred_on: "2026-12-20",
          note: "dinner",
        })
      );
    });

    // createTransaction must NOT have been called
    expect(mockCreateTransaction).not.toHaveBeenCalled();

    // onCreated callback fired with the updated transaction
    expect(onCreated).toHaveBeenCalledWith(updatedTxn);
  });
});
