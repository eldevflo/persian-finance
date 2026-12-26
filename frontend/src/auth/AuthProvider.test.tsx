import { render, act, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";

// Mock the api/auth module
vi.mock("../api/auth", () => ({
  login: vi.fn(),
  register: vi.fn(),
  requestOtp: vi.fn(),
  verifyOtp: vi.fn(),
  getMe: vi.fn(),
}));

// Mock the auth/tokenStore module
vi.mock("./tokenStore", () => ({
  setTokens: vi.fn(),
  clearTokens: vi.fn(),
  getAccessToken: vi.fn(),
}));

import * as authApi from "../api/auth";
import * as tokenStore from "./tokenStore";
import { AuthProvider } from "./AuthProvider";
import { useAuth } from "./useAuth";

function TestConsumer() {
  const auth = useAuth();
  return (
    <div>
      <span data-testid="user">{auth.user ? auth.user.email ?? "no-email" : "null"}</span>
      <span data-testid="isAuth">{String(auth.isAuthenticated)}</span>
      <button
        data-testid="login-btn"
        onClick={() => auth.login({ identifier: "user@test.com", password: "pass123" })}
      />
    </div>
  );
}

function Wrapper({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}

describe("AuthProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // By default no token stored
    vi.mocked(tokenStore.getAccessToken).mockReturnValue(null);
  });

  it("login_stores_tokens_and_sets_user", async () => {
    const fakeTokenPair = {
      access_token: "access-abc",
      refresh_token: "refresh-xyz",
      token_type: "bearer",
    };
    const fakeUser = {
      id: 1,
      email: "user@test.com",
      phone: null,
      display_name: "Test User",
      currency: "IRR" as const,
      theme: "light" as const,
      monthly_income: null,
      onboarding_completed: false,
    };

    vi.mocked(authApi.login).mockResolvedValue(fakeTokenPair);
    vi.mocked(authApi.getMe).mockResolvedValue(fakeUser);

    const { getByTestId } = render(
      <Wrapper>
        <TestConsumer />
      </Wrapper>
    );

    // Trigger login
    await act(async () => {
      getByTestId("login-btn").click();
      // let promises settle
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(getByTestId("user").textContent).toBe("user@test.com");
    });

    // Tokens should have been stored
    expect(tokenStore.setTokens).toHaveBeenCalledWith({
      access: "access-abc",
      refresh: "refresh-xyz",
    });

    // getMe should have been called to load user
    expect(authApi.getMe).toHaveBeenCalled();

    // isAuthenticated should be true
    expect(getByTestId("isAuth").textContent).toBe("true");
  });
});
