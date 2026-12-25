import React, { createContext, useContext, useEffect, useState } from "react";
import * as authApi from "../api/auth";
import * as tokenStore from "./tokenStore";
import type { UserOut, LoginBody, RegisterBody, OtpRequestBody, OtpRequestResponse } from "../api/types";

export interface AuthContextValue {
  user: UserOut | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (body: LoginBody) => Promise<void>;
  register: (body: RegisterBody) => Promise<void>;
  requestOtp: (body: OtpRequestBody) => Promise<OtpRequestResponse>;
  verifyOtp: (body: { phone: string; code: string }) => Promise<void>;
  logout: () => void;
  /** Update the in-memory user (e.g. after patchMe). */
  setUser: (user: UserOut) => void;
  /** Re-fetch /me and update the in-memory user. */
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserOut | null>(null);
  const [loading, setLoading] = useState(false);

  // On mount: restore session if a token exists
  useEffect(() => {
    const token = tokenStore.getAccessToken();
    if (!token) return;

    setLoading(true);
    authApi
      .getMe()
      .then((u) => setUser(u))
      .catch(() => {
        tokenStore.clearTokens();
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(body: LoginBody): Promise<void> {
    const pair = await authApi.login(body);
    tokenStore.setTokens({ access: pair.access_token, refresh: pair.refresh_token });
    const me = await authApi.getMe();
    setUser(me);
  }

  async function register(body: RegisterBody): Promise<void> {
    const pair = await authApi.register(body);
    tokenStore.setTokens({ access: pair.access_token, refresh: pair.refresh_token });
    const me = await authApi.getMe();
    setUser(me);
  }

  async function requestOtp(body: OtpRequestBody): Promise<OtpRequestResponse> {
    return authApi.requestOtp(body);
  }

  async function verifyOtp(body: { phone: string; code: string }): Promise<void> {
    const pair = await authApi.verifyOtp(body);
    tokenStore.setTokens({ access: pair.access_token, refresh: pair.refresh_token });
    const me = await authApi.getMe();
    setUser(me);
  }

  function logout(): void {
    tokenStore.clearTokens();
    setUser(null);
  }

  async function refreshUser(): Promise<void> {
    const me = await authApi.getMe();
    setUser(me);
  }

  const isAuthenticated = user !== null || tokenStore.getAccessToken() !== null;

  return (
    <AuthContext.Provider
      value={{ user, loading, isAuthenticated, login, register, requestOtp, verifyOtp, logout, setUser, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/** Internal hook — prefer the public useAuth exported from useAuth.ts */
export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

