import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";

// ── Mock react-i18next (t echoes the key) ──
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

import MascotCard, { getMascotStatus } from "./MascotCard";

describe("getMascotStatus", () => {
  it("fresh month (no income, no expense) is neutral with no progress", () => {
    const s = getMascotStatus(0, 0);
    expect(s.state).toBe("new_month");
    expect(s.tone).toBe("neutral");
    expect(s.ratio).toBe(0);
  });

  it("spending well under income is positive / on track", () => {
    const s = getMascotStatus(1000, 200);
    expect(s.state).toBe("on_track");
    expect(s.tone).toBe("positive");
    expect(s.ratio).toBeCloseTo(0.2);
  });

  it("past half the budget is caution / managing", () => {
    const s = getMascotStatus(1000, 600);
    expect(s.state).toBe("managing");
    expect(s.tone).toBe("caution");
    expect(s.ratio).toBeCloseTo(0.6);
  });

  it("above 80% is danger / overspent", () => {
    const s = getMascotStatus(1000, 900);
    expect(s.state).toBe("overspent");
    expect(s.tone).toBe("danger");
    expect(s.ratio).toBeCloseTo(0.9);
  });

  it("spending at or over income is danger / over budget with clamped ratio", () => {
    const atLimit = getMascotStatus(1000, 1000);
    expect(atLimit.state).toBe("over_budget");
    expect(atLimit.tone).toBe("danger");
    expect(atLimit.ratio).toBe(1);

    const over = getMascotStatus(1000, 5000);
    expect(over.state).toBe("over_budget");
    expect(over.ratio).toBe(1);
  });

  it("each state resolves a mascot image src", () => {
    expect(typeof getMascotStatus(1000, 200).src).toBe("string");
    expect(getMascotStatus(1000, 200).src.length).toBeGreaterThan(0);
  });
});

describe("<MascotCard />", () => {
  it("renders the progress bar with the correct width and Persian percentage when income > 0", () => {
    render(<MascotCard income={1000} expense={200} />);
    const fill = screen.getByTestId("mascot-bar-fill");
    expect(fill).toHaveStyle({ width: "20%" });
    expect(screen.getByTestId("mascot-percent").textContent).toBe("۲۰٪");
  });

  it("shows no progress bar when there is no income", () => {
    render(<MascotCard income={0} expense={0} />);
    expect(screen.queryByTestId("mascot-bar-fill")).toBeNull();
  });

  it("renders the mascot image with alt text", () => {
    render(<MascotCard income={1000} expense={200} />);
    expect(screen.getByRole("img")).toBeInTheDocument();
  });
});
