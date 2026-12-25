import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";

// ── Mock react-i18next ──
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

// ── Mock useAuth with IRR currency ──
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

import SummaryCards from "./SummaryCards";
import type { SummaryOut } from "../../api/types";

const MOCK_SUMMARY: SummaryOut = {
  income: 5000000, // 5,000,000 IRR
  expense: 2000000, // 2,000,000 IRR
  net: 3000000,    // 3,000,000 IRR
  by_category: [],
  by_day: [],
};

describe("SummaryCards", () => {
  it("renders_net_in_user_currency", () => {
    render(<SummaryCards summary={MOCK_SUMMARY} />);

    // IRR uses Persian digits: 3,000,000 → "۳٬۰۰۰٬۰۰۰ ریال"
    // The net card should contain Persian-formatted amount and "ریال"
    const netText = screen.getByTestId("net-amount");
    expect(netText.textContent).toContain("ریال");
    // Persian digit for 3 is ۳
    expect(netText.textContent).toContain("۳");
  });
});
