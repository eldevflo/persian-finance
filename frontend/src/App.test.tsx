import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";

// Mock useAuth so unauthenticated → Login page renders
vi.mock("./auth/useAuth", () => ({
  useAuth: () => ({
    user: null,
    loading: false,
    isAuthenticated: false,
    login: vi.fn(),
    register: vi.fn(),
    requestOtp: vi.fn(),
    verifyOtp: vi.fn(),
    logout: vi.fn(),
  }),
}));

// Mock AuthProvider so we don't hit token-store / API
vi.mock("./auth/AuthProvider", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  AuthContext: {},
}));

import React from "react";
import App from "./App";

describe("App", () => {
  it("renders_login_page_when_unauthenticated", () => {
    render(<App />);
    // Unauthenticated users are redirected to /login which renders the login form.
    expect(screen.getByTestId("submit-btn")).toBeInTheDocument();
    // RTL direction is set in main.tsx (not in App component) — not asserted here.
  });
});
