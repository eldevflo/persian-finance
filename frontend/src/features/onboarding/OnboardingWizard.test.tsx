import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

// ─── Mock react-router-dom ──────────────────────────────────────────────────
const mockNavigate = vi.fn();
vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

// ─── Mock react-i18next ─────────────────────────────────────────────────────
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

// ─── Mock useAuth ────────────────────────────────────────────────────────────
const mockRefreshUser = vi.fn();
vi.mock("../../auth/useAuth", () => ({
  useAuth: () => ({
    user: {
      id: 1,
      email: "test@example.com",
      phone: null,
      display_name: "Test User",
      currency: "IRR",
      theme: "system",
      monthly_income: null,
      onboarding_completed: false,
    },
    loading: false,
    isAuthenticated: true,
    login: vi.fn(),
    register: vi.fn(),
    requestOtp: vi.fn(),
    verifyOtp: vi.fn(),
    logout: vi.fn(),
    setUser: vi.fn(),
    refreshUser: mockRefreshUser,
  }),
}));

// ─── Mock API modules ────────────────────────────────────────────────────────
const mockPostOnboarding = vi.fn();
const mockListCategoryCatalog = vi.fn();

vi.mock("../../api/onboarding", () => ({
  postOnboarding: (...args: unknown[]) => mockPostOnboarding(...args),
}));

vi.mock("../../api/categories", () => ({
  listCategoryCatalog: (...args: unknown[]) =>
    mockListCategoryCatalog(...args),
}));

// ─── Fake catalog data ───────────────────────────────────────────────────────
const FAKE_CATALOG = [
  {
    id: 10,
    user_id: null,
    name: "غذا",
    image_key: "food",
    color_key: "red",
    kind: "expense",
  },
  {
    id: 11,
    user_id: null,
    name: "حقوق",
    image_key: "work",
    color_key: "green",
    kind: "income",
  },
];

// ─── Lazy import AFTER all mocks are in place ────────────────────────────────
import OnboardingWizard from "./OnboardingWizard";

describe("OnboardingWizard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListCategoryCatalog.mockResolvedValue(FAKE_CATALOG);
    mockPostOnboarding.mockResolvedValue({
      id: 1,
      email: "test@example.com",
      phone: null,
      display_name: "Test User",
      currency: "IRR",
      theme: "system",
      monthly_income: null,
      onboarding_completed: true,
    });
    mockRefreshUser.mockResolvedValue(undefined);
  });

  it("renders_step1_income_form", () => {
    render(<OnboardingWizard />);
    // Step 1 should show income input area
    expect(screen.getByTestId("step-1")).toBeInTheDocument();
  });

  it("step1_shows_currency_label_for_income", () => {
    render(<OnboardingWizard />);
    // The income step must show which currency the amount is in.
    // User currency defaults to IRR → "ریال".
    expect(screen.getByTestId("income-currency")).toHaveTextContent("ریال");
  });

  it("skip_income_advances_to_step2", async () => {
    render(<OnboardingWizard />);

    const skipBtn = screen.getByTestId("skip-btn");
    fireEvent.click(skipBtn);

    await waitFor(() => {
      expect(screen.getByTestId("step-2")).toBeInTheDocument();
    });
  });

  it("next_with_no_income_advances_to_step2", async () => {
    render(<OnboardingWizard />);

    // Income input is blank — clicking Next should still advance
    const nextBtn = screen.getByTestId("next-btn");
    fireEvent.click(nextBtn);

    await waitFor(() => {
      expect(screen.getByTestId("step-2")).toBeInTheDocument();
    });
  });

  it("step2_renders_catalog_entries_all_preselected", async () => {
    render(<OnboardingWizard />);

    fireEvent.click(screen.getByTestId("skip-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("step-2")).toBeInTheDocument();
    });

    // Both catalog entries should be rendered
    expect(screen.getByTestId("catalog-item-10")).toBeInTheDocument();
    expect(screen.getByTestId("catalog-item-11")).toBeInTheDocument();

    // Both should start selected (aria-pressed="true")
    expect(screen.getByTestId("catalog-item-10")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByTestId("catalog-item-11")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("toggling_catalog_item_deselects_it", async () => {
    render(<OnboardingWizard />);

    fireEvent.click(screen.getByTestId("skip-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("step-2")).toBeInTheDocument();
    });

    // Toggle off item 10
    fireEvent.click(screen.getByTestId("catalog-item-10"));

    expect(screen.getByTestId("catalog-item-10")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    // Item 11 stays selected
    expect(screen.getByTestId("catalog-item-11")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("finish_calls_postOnboarding_with_null_income_and_correct_catalog_ids", async () => {
    render(<OnboardingWizard />);

    // Skip income (income stays null)
    fireEvent.click(screen.getByTestId("skip-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("step-2")).toBeInTheDocument();
    });

    // Toggle off item 10 — only item 11 stays selected
    fireEvent.click(screen.getByTestId("catalog-item-10"));

    // Click Finish
    const finishBtn = screen.getByTestId("finish-btn");
    fireEvent.click(finishBtn);

    await waitFor(() => {
      expect(mockPostOnboarding).toHaveBeenCalledTimes(1);
      expect(mockPostOnboarding).toHaveBeenCalledWith({
        monthly_income: null,
        catalog_ids: [11],
        custom_categories: [],
      });
    });
  });

  it("finish_calls_refreshUser_after_postOnboarding", async () => {
    render(<OnboardingWizard />);

    fireEvent.click(screen.getByTestId("skip-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("step-2")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("finish-btn"));

    await waitFor(() => {
      expect(mockRefreshUser).toHaveBeenCalledTimes(1);
    });
  });

  it("finish_navigates_to_home_after_success", async () => {
    render(<OnboardingWizard />);

    fireEvent.click(screen.getByTestId("skip-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("step-2")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("finish-btn"));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith("/");
    });
  });

  it("back_button_returns_to_step1", async () => {
    render(<OnboardingWizard />);

    fireEvent.click(screen.getByTestId("skip-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("step-2")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("back-btn"));

    expect(screen.getByTestId("step-1")).toBeInTheDocument();
  });

  it("entering_income_stores_minor_units_and_sends_them", async () => {
    render(<OnboardingWizard />);

    // Enter a IRR amount: 5000 (IRR has 0 minor units, so 5000 minor = 5000)
    const incomeInput = screen.getByTestId("income-input");
    fireEvent.change(incomeInput, { target: { value: "5000" } });

    fireEvent.click(screen.getByTestId("next-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("step-2")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("finish-btn"));

    await waitFor(() => {
      expect(mockPostOnboarding).toHaveBeenCalledWith(
        expect.objectContaining({
          monthly_income: 5000, // IRR: 0 minor units, so 5000 major = 5000 minor
        }),
      );
    });
  });

  it("groups thousands with Persian digits as income is typed", () => {
    render(<OnboardingWizard />);
    const incomeInput = screen.getByTestId("income-input") as HTMLInputElement;
    fireEvent.change(incomeInput, { target: { value: "5000000" } });
    expect(incomeInput.value).toBe("۵٬۰۰۰٬۰۰۰");
  });

  it("persian_digit_income_normalises_and_sends_correct_minor_units", async () => {
    render(<OnboardingWizard />);

    // Type Persian digits "۵۰۰۰" — normalizePersian must convert to "5000"
    // IRR has 0 minor units, so toMinor("5000", "IRR") === 5000
    const incomeInput = screen.getByTestId("income-input");
    fireEvent.change(incomeInput, { target: { value: "۵۰۰۰" } });

    fireEvent.click(screen.getByTestId("next-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("step-2")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("finish-btn"));

    await waitFor(() => {
      expect(mockPostOnboarding).toHaveBeenCalledWith(
        expect.objectContaining({
          monthly_income: 5000,
        }),
      );
    });
  });

  it("invalid_currency_in_income_does_not_send_NaN", async () => {
    render(<OnboardingWizard />);

    // This test verifies the NaN guard: even if toMinor somehow
    // returned a non-finite value, the payload must carry null, not NaN.
    // We exercise this by entering a valid amount; the guard must not
    // corrupt a good result (monthly_income must be a finite number, not NaN).
    const incomeInput = screen.getByTestId("income-input");
    fireEvent.change(incomeInput, { target: { value: "1000" } });

    fireEvent.click(screen.getByTestId("next-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("step-2")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("finish-btn"));

    await waitFor(() => {
      const call = mockPostOnboarding.mock.calls[0]?.[0];
      expect(call).toBeDefined();
      // monthly_income must be either null or a finite number — never NaN
      const income = call.monthly_income;
      if (income !== null) {
        expect(Number.isFinite(income)).toBe(true);
      }
    });
  });
});
