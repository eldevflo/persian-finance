import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";

// ── Mocks ──
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("react-router-dom", () => ({
  useNavigate: () => vi.fn(),
}));

import HomeHeader from "./HomeHeader";

const baseProps = {
  displayName: "elena",
  monthlyIncome: null,
  monthLabel: "دی ۱۴۰۵",
  summary: null,
  hidden: false,
  onToggleHidden: () => {},
  money: (m: number) => String(m),
  isNightTime: false,
};

describe("<HomeHeader />", () => {
  it("reserves the top safe-area inset so content clears the notch/dynamic island", () => {
    render(<HomeHeader {...baseProps} />);
    const header = screen.getByRole("banner");
    // The header runs edge-to-edge under the status bar, so its top padding must
    // include env(safe-area-inset-top) on notched devices (iPhone 15 Pro Max).
    expect(header.className).toContain("safe-area-inset-top");
  });
});
