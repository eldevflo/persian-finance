import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";

// Mock useAuth hook
const mockLogin = vi.fn();

vi.mock("../auth/useAuth", () => ({
  useAuth: () => ({
    login: mockLogin,
    user: null,
    isAuthenticated: false,
    loading: false,
    register: vi.fn(),
    requestOtp: vi.fn(),
    verifyOtp: vi.fn(),
    logout: vi.fn(),
  }),
}));

// Mock react-router-dom Link/navigate
vi.mock("react-router-dom", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
  useNavigate: () => vi.fn(),
}));

// Mock react-i18next
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

import Login from "./Login";
import { ApiError } from "../api/client";

describe("Login page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("submitting_valid_credentials_calls_login", async () => {
    mockLogin.mockResolvedValue(undefined);

    render(<Login />);

    // Fill in the form
    const identifierInput = screen.getByTestId("identifier-input");
    const passwordInput = screen.getByTestId("password-input");
    const submitBtn = screen.getByTestId("submit-btn");

    fireEvent.change(identifierInput, { target: { value: "user@test.com" } });
    fireEvent.change(passwordInput, { target: { value: "password123" } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        identifier: "user@test.com",
        password: "password123",
      });
    });
  });

  it("renders_login_illustration", () => {
    render(<Login />);
    expect(screen.getByRole("img", { name: /.+/ })).toBeInTheDocument();
  });

  it("does_not_call_login_when_fields_empty", async () => {
    render(<Login />);
    fireEvent.click(screen.getByTestId("submit-btn"));
    await waitFor(() => {
      expect(mockLogin).not.toHaveBeenCalled();
      expect(screen.getByTestId("error-message")).toBeInTheDocument();
    });
  });

  it("does_not_call_login_when_only_identifier_filled", async () => {
    render(<Login />);
    fireEvent.change(screen.getByTestId("identifier-input"), {
      target: { value: "user@test.com" },
    });
    fireEvent.click(screen.getByTestId("submit-btn"));
    await waitFor(() => {
      expect(mockLogin).not.toHaveBeenCalled();
      expect(screen.getByTestId("error-message")).toBeInTheDocument();
    });
  });

  it("does_not_call_login_when_only_password_filled", async () => {
    render(<Login />);
    fireEvent.change(screen.getByTestId("password-input"), {
      target: { value: "pass123" },
    });
    fireEvent.click(screen.getByTestId("submit-btn"));
    await waitFor(() => {
      expect(mockLogin).not.toHaveBeenCalled();
      expect(screen.getByTestId("error-message")).toBeInTheDocument();
    });
  });

  it("shows_error_on_invalid_credentials", async () => {
    mockLogin.mockRejectedValue(new ApiError(401, "اطلاعات وارد شده اشتباه است", "Unauthorized"));

    render(<Login />);

    const identifierInput = screen.getByTestId("identifier-input");
    const passwordInput = screen.getByTestId("password-input");
    const submitBtn = screen.getByTestId("submit-btn");

    fireEvent.change(identifierInput, { target: { value: "wrong@test.com" } });
    fireEvent.change(passwordInput, { target: { value: "wrongpass" } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByTestId("error-message")).toBeInTheDocument();
    });
  });
});
