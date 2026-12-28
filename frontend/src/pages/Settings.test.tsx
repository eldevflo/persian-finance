import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

// ── Mock patchMe ────────────────────────────────────────────────────────────
const mockPatchMe = vi.fn();

vi.mock("../api/auth", () => ({
  patchMe: (...args: unknown[]) => mockPatchMe(...args),
  getMe: vi.fn().mockResolvedValue({
    id: 1,
    email: "test@test.com",
    phone: null,
    display_name: "Test",
    currency: "IRR",
    theme: "light",
  }),
}));

// ── Mock useAuth ─────────────────────────────────────────────────────────────
const mockSetUser = vi.fn();
const mockLogout = vi.fn();

vi.mock("../auth/useAuth", () => ({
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
    login: vi.fn(),
    register: vi.fn(),
    requestOtp: vi.fn(),
    verifyOtp: vi.fn(),
    logout: mockLogout,
    setUser: mockSetUser,
  }),
}));

// ── Mock useTheme ─────────────────────────────────────────────────────────────
const mockSetTheme = vi.fn();

vi.mock("../theme/useTheme", () => ({
  useTheme: () => ({
    theme: "light",
    setTheme: mockSetTheme,
    resolved: "light",
  }),
}));

// ── Mock useCategories ───────────────────────────────────────────────────────
vi.mock("../features/categories/useCategories", () => ({
  useCategories: () => ({
    categories: [],
    loading: false,
    error: null,
    reload: vi.fn(),
  }),
}));

// ── Mock react-i18next ───────────────────────────────────────────────────────
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

// ── Mock categories API ──────────────────────────────────────────────────────
vi.mock("../api/categories", () => ({
  listCategories: vi.fn().mockResolvedValue([]),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  deleteCategory: vi.fn(),
}));

import Settings from "./Settings";

describe("Settings page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("changing_currency_calls_patch_me", async () => {
    mockPatchMe.mockResolvedValue({
      id: 1,
      email: "test@test.com",
      phone: null,
      display_name: "Test",
      currency: "TOMAN",
      theme: "light",
    });

    render(<Settings />);

    // Open the currency combobox and pick تومان
    const currencySelect = screen.getByTestId("currency-select");
    fireEvent.focus(currencySelect);
    fireEvent.mouseDown(screen.getByText("تومان (TOMAN)"));

    await waitFor(() => {
      expect(mockPatchMe).toHaveBeenCalledWith({ currency: "TOMAN" });
    });
  });

  it("toggling_theme_updates_resolved_theme", async () => {
    render(<Settings />);

    // Find dark theme button and click it
    const darkBtn = screen.getByTestId("theme-dark");
    fireEvent.click(darkBtn);

    await waitFor(() => {
      expect(mockSetTheme).toHaveBeenCalledWith("dark");
    });
  });

  it("clicking_logout_calls_logout", async () => {
    render(<Settings />);

    fireEvent.click(screen.getByTestId("logout-button"));

    await waitFor(() => {
      expect(mockLogout).toHaveBeenCalledTimes(1);
    });
  });
});
