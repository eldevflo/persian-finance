import { apiClient } from "./client";
import type {
  TokenPair,
  RegisterBody,
  LoginBody,
  OtpRequestBody,
  OtpRequestResponse,
  OtpVerifyBody,
  UserOut,
  PatchMeBody,
} from "./types";

/** Register a new user (email or phone + password). Returns a token pair. */
export function register(body: RegisterBody): Promise<TokenPair> {
  return apiClient<TokenPair>("/auth/register", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Log in with identifier (email or phone) + password. Returns a token pair. */
export function login(body: LoginBody): Promise<TokenPair> {
  return apiClient<TokenPair>("/auth/login", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Refresh an access token using the stored refresh token. */
export function refresh(refreshToken: string): Promise<TokenPair> {
  return apiClient<TokenPair>("/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
}

/** Request an OTP for a phone number. */
export function requestOtp(body: OtpRequestBody): Promise<OtpRequestResponse> {
  return apiClient<OtpRequestResponse>("/auth/otp/request", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Verify an OTP code for a phone number. Returns a token pair on success. */
export function verifyOtp(body: OtpVerifyBody): Promise<TokenPair> {
  return apiClient<TokenPair>("/auth/otp/verify", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Get the currently authenticated user's profile. */
export function getMe(): Promise<UserOut> {
  return apiClient<UserOut>("/me");
}

/** Update the currently authenticated user's profile. */
export function patchMe(body: PatchMeBody): Promise<UserOut> {
  return apiClient<UserOut>("/me", {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}
