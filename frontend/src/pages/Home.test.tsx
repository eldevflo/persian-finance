import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { MemoryRouter } from "react-router-dom";
import { jalaliMonthKey } from "../lib/dates";
import { formatMoney } from "../lib/currency";

// ── Determine expected values at the same time the component would ───────────
const todayIso = new Date().toISOString().slice(0, 10);

// Compute the first day of the current Jalali month as ISO (mirrors Home.tsx logic)
import { toJalaali, toGregorian } from "jalaali-js";
function firstDayOfCurrentJalaliMonth(): string {
  const now = new Date();
  const { jy, jm } = toJalaali(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const { gy, gm, gd } = toGregorian(jy, jm, 1);
  return `${gy}-${String(gm).padStart(2, "0")}-${String(gd).padStart(2, "0")}`;
}
const expectedMonthKey = jalaliMonthKey(todayIso);
const expectedOccurredOn = firstDayOfCurrentJalaliMonth();

// ── Mock syncIncome ──────────────────────────────────────────────────────────
const mockSyncIncome = vi.fn();

vi.mock("../api/onboarding", () => ({
  syncIncome: (...args: unknown[]) => mockSyncIncome(...args),
  postOnboarding: vi.fn(),
}));

// ── Mock useSummary ──────────────────────────────────────────────────────────
const mockReloadSummary = vi.fn();

vi.mock("../features/summary/useSummary", () => ({
  useSummary: () => ({
    summary: {
      income: 5000000,
      expense: 1200000,
      net: 3800000,
      by_category: [],
      by_day: [],
    },
    loading: false,
    error: null,
    reload: mockReloadSummary,
  }),
}));

// ── Mock listTransactions ────────────────────────────────────────────────────
vi.mock("../api/transactions", () => ({
  listTransactions: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  createTransaction: vi.fn(),
  updateTransaction: vi.fn(),
  deleteTransaction: vi.fn(),
}));

// ── Mock SpendingDonut & TrendBars to avoid canvas issues ───────────────────
vi.mock("../features/summary/SpendingDonut", () => ({
  default: () => <div data-testid="spending-donut" />,
}));

vi.mock("../features/summary/TrendBars", () => ({
  default: () => <div data-testid="trend-bars" />,
}));

// ── Mock react-i18next ───────────────────────────────────────────────────────
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

// ── Mock react-router-dom (keep MemoryRouter from real module for routing) ───
vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return {
    ...actual,
    useNavigate: () => vi.fn(),
  };
});

// ── Mock framer-motion to avoid animation issues in tests ───────────────────
vi.mock("framer-motion", () => ({
  motion: {
    header: ({ children, ...props }: React.HTMLAttributes<HTMLElement>) =>
      React.createElement("header", props, children),
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) =>
      React.createElement("div", props, children),
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) =>
    React.createElement(React.Fragment, null, children),
}));

// ── Mock useAuth ─────────────────────────────────────────────────────────────
const mockUseAuth = vi.fn();

vi.mock("../auth/useAuth", () => ({
  useAuth: () => mockUseAuth(),
}));

// ── Helpers ──────────────────────────────────────────────────────────────────
const baseUser = {
  id: 1,
  email: "test@test.com",
  phone: null,
  display_name: "تست",
  currency: "IRR" as const,
  theme: "light" as const,
  onboarding_completed: true,
  monthly_income: null as number | null,
};

function renderHome() {
  return render(
    <MemoryRouter>
      <Home />
    </MemoryRouter>,
  );
}

import Home from "./Home";

describe("Home page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSyncIncome.mockResolvedValue({ ...baseUser, monthly_income: 10000000 });
  });

  // ── (a) monthly_income is a number ─────────────────────────────────────────
  describe("when user has monthly_income set", () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        ...baseUser,
        user: { ...baseUser, monthly_income: 10000000 },
      });
    });

    it("renders the monthly-income element with the formatted amount", async () => {
      await act(async () => {
        renderHome();
      });

      const el = screen.getByTestId("monthly-income");
      expect(el).toBeInTheDocument();

      const expected = formatMoney(10000000, "IRR");
      expect(el.textContent).toContain(expected.replace(/ /g, "").slice(0, 5)); // at minimum the digits are present
    });

    it("calls syncIncome once on mount with correct month_key and occurred_on", async () => {
      await act(async () => {
        renderHome();
      });

      await waitFor(() => {
        expect(mockSyncIncome).toHaveBeenCalledTimes(1);
      });

      expect(mockSyncIncome).toHaveBeenCalledWith({
        month_key: expectedMonthKey,
        occurred_on: expectedOccurredOn,
      });
    });
  });

  // ── (b) monthly_income is null ─────────────────────────────────────────────
  describe("when user has monthly_income null", () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        ...baseUser,
        user: { ...baseUser, monthly_income: null },
      });
    });

    it("does NOT render the monthly-income element", async () => {
      await act(async () => {
        renderHome();
      });

      expect(screen.queryByTestId("monthly-income")).toBeNull();
    });

    it("does NOT call syncIncome", async () => {
      await act(async () => {
        renderHome();
      });

      // Give any potential async calls time to settle
      await new Promise((r) => setTimeout(r, 50));
      expect(mockSyncIncome).not.toHaveBeenCalled();
    });
  });

  // ── (c) toggling hide blanks the reference ─────────────────────────────────
  describe("hide toggle", () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        ...baseUser,
        user: { ...baseUser, monthly_income: 10000000 },
      });
    });

    it("blanks the monthly-income display when hide is toggled", async () => {
      await act(async () => {
        renderHome();
      });

      // Confirm it's showing real amount first
      const el = screen.getByTestId("monthly-income");
      expect(el.textContent).not.toContain("••••••");

      // Toggle hide
      const hideBtn = screen.getByRole("button", { name: /پنهان کردن مبلغ|نمایش مبلغ/ });
      fireEvent.click(hideBtn);

      // Now the amount should be masked
      await waitFor(() => {
        expect(screen.getByTestId("monthly-income").textContent).toContain("••••••");
      });
    });
  });
});
