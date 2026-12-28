import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";

const mockRequestOtp = vi.fn();
const mockVerifyOtp = vi.fn();

vi.mock("../auth/useAuth", () => ({
  useAuth: () => ({
    requestOtp: mockRequestOtp,
    verifyOtp: mockVerifyOtp,
    login: vi.fn(),
    register: vi.fn(),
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

import OtpLogin from "./OtpLogin";

describe("OtpLogin page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does_not_call_requestOtp_when_phone_empty", async () => {
    render(<OtpLogin />);
    fireEvent.click(screen.getByTestId("request-btn"));
    await waitFor(() => {
      expect(mockRequestOtp).not.toHaveBeenCalled();
      expect(screen.getByTestId("error-message")).toBeInTheDocument();
    });
  });

  it("advances_to_code_step_when_phone_filled", async () => {
    mockRequestOtp.mockResolvedValue(undefined);
    render(<OtpLogin />);
    fireEvent.change(screen.getByTestId("phone-input"), {
      target: { value: "09120000000" },
    });
    fireEvent.click(screen.getByTestId("request-btn"));
    await waitFor(() => {
      expect(mockRequestOtp).toHaveBeenCalledWith({ phone: "09120000000" });
      expect(screen.getByTestId("code-input")).toBeInTheDocument();
    });
  });

  it("does_not_call_verifyOtp_when_code_empty", async () => {
    mockRequestOtp.mockResolvedValue(undefined);
    render(<OtpLogin />);
    fireEvent.change(screen.getByTestId("phone-input"), {
      target: { value: "09120000000" },
    });
    fireEvent.click(screen.getByTestId("request-btn"));
    await waitFor(() => expect(screen.getByTestId("code-input")).toBeInTheDocument());

    fireEvent.click(screen.getByTestId("verify-btn"));
    await waitFor(() => {
      expect(mockVerifyOtp).not.toHaveBeenCalled();
      expect(screen.getByTestId("error-message")).toBeInTheDocument();
    });
  });
});
