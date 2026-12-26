import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

// Mock useAuth hook
vi.mock("../auth/useAuth", () => ({
  useAuth: vi.fn(),
}));

import { useAuth } from "../auth/useAuth";
import RequireOnboarded from "./RequireOnboarded";

const mockUseAuth = useAuth as ReturnType<typeof vi.fn>;

/** Minimal full UserOut satisfying the interface */
function makeUser(onboarding_completed: boolean) {
  return {
    id: 1,
    email: "test@test.com",
    phone: null,
    display_name: "Test User",
    currency: "IRR" as const,
    theme: "system" as const,
    monthly_income: null,
    onboarding_completed,
  };
}

describe("RequireOnboarded", () => {
  it("redirects_to_onboarding_when_onboarding_not_completed", () => {
    mockUseAuth.mockReturnValue({
      user: makeUser(false),
      loading: false,
      isAuthenticated: true,
      login: vi.fn(),
      register: vi.fn(),
      requestOtp: vi.fn(),
      verifyOtp: vi.fn(),
      logout: vi.fn(),
      setUser: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route element={<RequireOnboarded />}>
            <Route path="/" element={<div>Protected Content</div>} />
          </Route>
          <Route path="/onboarding" element={<div>Onboarding Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText("Onboarding Page")).toBeInTheDocument();
    expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
  });

  it("renders_children_when_onboarding_completed", () => {
    mockUseAuth.mockReturnValue({
      user: makeUser(true),
      loading: false,
      isAuthenticated: true,
      login: vi.fn(),
      register: vi.fn(),
      requestOtp: vi.fn(),
      verifyOtp: vi.fn(),
      logout: vi.fn(),
      setUser: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route element={<RequireOnboarded />}>
            <Route path="/" element={<div>Protected Content</div>} />
          </Route>
          <Route path="/onboarding" element={<div>Onboarding Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText("Protected Content")).toBeInTheDocument();
    expect(screen.queryByText("Onboarding Page")).not.toBeInTheDocument();
  });

  it("shows_loading_state_while_session_restoring", () => {
    mockUseAuth.mockReturnValue({
      user: null,
      loading: true,
      isAuthenticated: false,
      login: vi.fn(),
      register: vi.fn(),
      requestOtp: vi.fn(),
      verifyOtp: vi.fn(),
      logout: vi.fn(),
      setUser: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route element={<RequireOnboarded />}>
            <Route path="/" element={<div>Protected Content</div>} />
          </Route>
          <Route path="/onboarding" element={<div>Onboarding Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    // Should NOT redirect to onboarding while loading
    expect(screen.queryByText("Onboarding Page")).not.toBeInTheDocument();
    expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
  });
});
