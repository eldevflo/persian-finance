import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { SummaryByCategory } from "../../api/types";
import { computeCategoryShares } from "./computeCategoryShares";

// ── Mock react-i18next ──
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

// ── Mock useAuth ──
vi.mock("../../auth/useAuth", () => ({
  useAuth: () => ({
    user: {
      id: 1,
      email: "test@test.com",
      phone: null,
      display_name: "Test",
      currency: "IRR",
      theme: "light",
    },
    loading: false,
    isAuthenticated: true,
  }),
}));

// ── Mock recharts ──
vi.mock("recharts", () => ({
  PieChart: ({ children }: { children: React.ReactNode }) => <div data-testid="pie-chart">{children}</div>,
  Pie: () => <div data-testid="pie" />,
  Cell: () => null,
  Tooltip: () => null,
  Legend: () => null,
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

// ── Mock useSummary to control what it returns ──
const mockUseSummary = vi.fn();
vi.mock("../summary/useSummary", () => ({
  useSummary: (range: { from: string; to: string }) => mockUseSummary(range),
}));

import CategoryBreakdown from "./CategoryBreakdown";

const MOCK_CATEGORIES: SummaryByCategory[] = [
  { category_id: 1, name: "خوراک", image_key: "food", color_key: "red", amount: 5000000 },
  { category_id: 2, name: "حمل‌ونقل", image_key: "transport", color_key: "blue", amount: 3000000 },
  { category_id: 3, name: "سرگرمی", image_key: "fun", color_key: "green", amount: 2000000 },
];

describe("computeCategoryShares", () => {
  it("shows_category_shares_summing_to_100", () => {
    const result = computeCategoryShares(MOCK_CATEGORIES);

    // Shares should sum to exactly 100
    const totalPercent = result.reduce((sum, r) => sum + r.percent, 0);
    expect(Math.round(totalPercent)).toBe(100);

    // Each item should retain its original fields
    expect(result[0].name).toBe("خوراک");
    expect(result[1].name).toBe("حمل‌ونقل");
    expect(result[2].name).toBe("سرگرمی");

    // Shares should be proportional: 50%, 30%, 20%
    expect(result[0].percent).toBeCloseTo(50, 1);
    expect(result[1].percent).toBeCloseTo(30, 1);
    expect(result[2].percent).toBeCloseTo(20, 1);
  });

  it("returns_empty_array_for_empty_input", () => {
    expect(computeCategoryShares([])).toEqual([]);
  });
});

describe("CategoryBreakdown", () => {
  const defaultRange = { from: "2026-12-01", to: "2026-12-31" };

  beforeEach(() => {
    mockUseSummary.mockReturnValue({
      summary: {
        income: 15000000,
        expense: 10000000,
        net: 5000000,
        by_category: MOCK_CATEGORIES,
        by_day: [],
      },
      loading: false,
      error: null,
      reload: vi.fn(),
    });
  });

  it("renders_category_rows_with_percent", () => {
    render(<CategoryBreakdown range={defaultRange} />);

    // Should show category names
    expect(screen.getByText("خوراک")).toBeInTheDocument();
    expect(screen.getByText("حمل‌ونقل")).toBeInTheDocument();
    expect(screen.getByText("سرگرمی")).toBeInTheDocument();
  });

  it("renders_percent_signs", () => {
    render(<CategoryBreakdown range={defaultRange} />);

    // Should display percentage signs
    const percentElements = screen.getAllByText(/٪|%/);
    expect(percentElements.length).toBeGreaterThan(0);
  });
});

describe("CategoryBreakdown range change", () => {
  it("changing_range_refetches_summary", () => {
    // Start with range A, then verify that if range changes, useSummary is called with new range
    const rangeA = { from: "2026-12-01", to: "2026-12-31" };
    const rangeB = { from: "2026-11-01", to: "2026-11-30" };

    mockUseSummary.mockReturnValue({
      summary: null,
      loading: false,
      error: null,
      reload: vi.fn(),
    });

    const { rerender } = render(<CategoryBreakdown range={rangeA} />);

    // useSummary should have been called with rangeA
    expect(mockUseSummary).toHaveBeenCalledWith(rangeA);

    // Re-render with a new range
    rerender(<CategoryBreakdown range={rangeB} />);

    // useSummary should have been called with rangeB
    expect(mockUseSummary).toHaveBeenCalledWith(rangeB);
  });
});
