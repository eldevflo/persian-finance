import {
  getAccessToken,
  getRefreshToken,
  setTokens,
  clearTokens,
} from "../auth/tokenStore";
import type { TokenPair } from "./types";

const BASE_URL =
  (typeof import.meta !== "undefined" &&
    (import.meta as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL) ||
  "http://localhost:8000";

/** Typed error thrown on any non-2xx response. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly detail: unknown,
    message?: string
  ) {
    super(message ?? `HTTP ${status}`);
    this.name = "ApiError";
  }
}

/** Build headers for a request, attaching the bearer token when available. */
function buildHeaders(extra?: HeadersInit): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(extra as Record<string, string>),
  };
  const token = getAccessToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

/** Call the refresh endpoint directly (no retry logic). Returns the new pair. */
async function doRefresh(): Promise<TokenPair> {
  const refreshToken = getRefreshToken();
  const res = await fetch(`${BASE_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.detail ?? body);
  }
  return res.json() as Promise<TokenPair>;
}

/**
 * Core fetch wrapper.
 *
 * - Attaches `Authorization: Bearer <token>` when a token exists.
 * - Parses the JSON body.
 * - Throws `ApiError` on non-2xx.
 * - On 401, attempts a one-time token refresh and retries the original request.
 *   If the refresh itself fails, clears tokens and rethrows.
 */
export async function apiClient<T = unknown>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const url = `${BASE_URL}${path}`;
  const headers = buildHeaders(init.headers as HeadersInit);

  const res = await fetch(url, { ...init, headers });

  if (res.ok) {
    // 204 No Content (e.g. DELETE) has no body — return undefined cast to T.
    if (res.status === 204) return undefined as unknown as T;
    return res.json() as Promise<T>;
  }

  // ── 401 handling: try refresh once ────────────────────────────────────────
  if (res.status === 401) {
    try {
      const pair = await doRefresh();
      setTokens({ access: pair.access_token, refresh: pair.refresh_token });
    } catch {
      clearTokens();
      // rethrow the original 401
      const body = await res.json().catch(() => ({}));
      throw new ApiError(res.status, (body as { detail?: unknown }).detail ?? body);
    }

    // Retry with new token
    const retryHeaders = buildHeaders(init.headers as HeadersInit);
    const retryRes = await fetch(url, { ...init, headers: retryHeaders });
    if (retryRes.ok) {
      if (retryRes.status === 204) return undefined as unknown as T;
      return retryRes.json() as Promise<T>;
    }
    const retryBody = await retryRes.json().catch(() => ({}));
    throw new ApiError(
      retryRes.status,
      (retryBody as { detail?: unknown }).detail ?? retryBody
    );
  }

  // ── All other non-2xx errors ───────────────────────────────────────────────
  const body = await res.json().catch(() => ({}));
  throw new ApiError(res.status, (body as { detail?: unknown }).detail ?? body);
}
