import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";

const mockRegister = vi.fn();

vi.mock("../auth/useAuth", () => ({
  useAuth: () => ({
    register: mockRegister,
    login: vi.fn(),
    requestOtp: vi.fn(),
    verifyOtp: vi.fn(),
    logout: vi.fn(),
    user: null,
    isAuthenticated: false,
    loading: false,
  }),
}));

vi.mock("react-router-dom", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
  useNavigate: () => vi.fn(),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

import Register from "./Register";

describe("Register page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does_not_call_register_when_all_empty", async () => {
    render(<Register />);
    fireEvent.click(screen.getByTestId("submit-btn"));
    await waitFor(() => {
      expect(mockRegister).not.toHaveBeenCalled();
      expect(screen.getByTestId("error-message")).toBeInTheDocument();
    });
  });

  it("does_not_call_register_when_no_identifier", async () => {
    render(<Register />);
    fireEvent.change(screen.getByTestId("password-input"), {
      target: { value: "pass123" },
    });
    fireEvent.click(screen.getByTestId("submit-btn"));
    await waitFor(() => {
      expect(mockRegister).not.toHaveBeenCalled();
      expect(screen.getByTestId("error-message")).toBeInTheDocument();
    });
  });

  it("does_not_call_register_when_no_password", async () => {
    render(<Register />);
    fireEvent.change(screen.getByTestId("email-input"), {
      target: { value: "user@test.com" },
    });
    fireEvent.click(screen.getByTestId("submit-btn"));
    await waitFor(() => {
      expect(mockRegister).not.toHaveBeenCalled();
      expect(screen.getByTestId("error-message")).toBeInTheDocument();
    });
  });

  it("calls_register_with_email_and_password", async () => {
    mockRegister.mockResolvedValue(undefined);
    render(<Register />);
    fireEvent.change(screen.getByTestId("email-input"), {
      target: { value: "user@test.com" },
    });
    fireEvent.change(screen.getByTestId("password-input"), {
      target: { value: "pass123" },
    });
    fireEvent.click(screen.getByTestId("submit-btn"));
    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        email: "user@test.com",
        password: "pass123",
      });
    });
  });
});
