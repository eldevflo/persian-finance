import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// We test the client module. Because tokenStore is a dependency, we can
// control it via the real module + direct localStorage manipulation.

// NOTE: imports below will fail (RED) until client.ts, tokenStore.ts exist.
import { apiClient, ApiError } from "./client";
import { setTokens, clearTokens } from "../auth/tokenStore";

function mockResponse(
  status: number,
  body: unknown,
  headers?: Record<string, string>
): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ "content-type": "application/json", ...headers }),
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(JSON.stringify(body)),
    clone: function () {
      return this;
    },
  } as unknown as Response;
}

beforeEach(() => {
  clearTokens();
  vi.restoreAllMocks();
});

afterEach(() => {
  clearTokens();
});

describe("attaches_bearer_token", () => {
  it("adds Authorization header when access token is stored", async () => {
    setTokens({ access: "test-access-token", refresh: "test-refresh-token" });

    const fetchMock = vi.fn().mockResolvedValue(
      mockResponse(200, { data: "ok" })
    );
    vi.stubGlobal("fetch", fetchMock);

    await apiClient("/me");

    expect(fetchMock).toHaveBeenCalledOnce();
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)["Authorization"]).toBe(
      "Bearer test-access-token"
    );
  });

  it("does not add Authorization header when no token stored", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      mockResponse(200, { data: "ok" })
    );
    vi.stubGlobal("fetch", fetchMock);

    await apiClient("/me");

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(headers["Authorization"]).toBeUndefined();
  });
});

describe("throws_ApiError_on_4xx", () => {
  it("rejects with ApiError on 404", async () => {
    clearTokens();
    const fetchMock = vi.fn().mockResolvedValue(
      mockResponse(404, { detail: "Not found" })
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(apiClient("/nonexistent")).rejects.toMatchObject({
      status: 404,
      detail: "Not found",
    });
  });

  it("ApiError is instanceof ApiError", async () => {
    clearTokens();
    const fetchMock = vi.fn().mockResolvedValue(
      mockResponse(400, { detail: "Bad request" })
    );
    vi.stubGlobal("fetch", fetchMock);

    let caught: unknown;
    try {
      await apiClient("/bad");
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(ApiError);
    expect((caught as ApiError).status).toBe(400);
  });
});

describe("refreshes_once_on_401_then_retries", () => {
  it("calls /auth/refresh on 401, retries original request with new token, refresh called exactly once", async () => {
    setTokens({ access: "old-access", refresh: "old-refresh" });

    const newPair = { access_token: "new-access", refresh_token: "new-refresh", token_type: "bearer" };

    let callCount = 0;
    const fetchMock = vi.fn().mockImplementation((url: string, init: RequestInit) => {
      callCount++;
      const urlStr = String(url);

      if (urlStr.endsWith("/auth/refresh")) {
        return Promise.resolve(mockResponse(200, newPair));
      }

      // First call to /me → 401; second → 200
      const authHeader = (init?.headers as Record<string, string>)?.["Authorization"] ?? "";
      if (authHeader === "Bearer old-access") {
        return Promise.resolve(mockResponse(401, { detail: "Unauthorized" }));
      }
      return Promise.resolve(mockResponse(200, { id: "user-1" }));
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await apiClient("/me");

    // The refresh endpoint must have been called exactly once
    const refreshCalls = fetchMock.mock.calls.filter((args: unknown[]) =>
      String(args[0]).endsWith("/auth/refresh")
    );
    expect(refreshCalls).toHaveLength(1);

    // The original endpoint must have been retried with the new token
    const meCalls = fetchMock.mock.calls.filter((args: unknown[]) =>
      String(args[0]).endsWith("/me")
    );
    expect(meCalls).toHaveLength(2);
    const retryHeaders = meCalls[1][1].headers as Record<string, string>;
    expect(retryHeaders["Authorization"]).toBe("Bearer new-access");

    expect(result).toEqual({ id: "user-1" });
  });

  it("clears tokens and rethrows when refresh fails", async () => {
    setTokens({ access: "old-access", refresh: "bad-refresh" });

    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (String(url).endsWith("/auth/refresh")) {
        return Promise.resolve(mockResponse(401, { detail: "Refresh invalid" }));
      }
      return Promise.resolve(mockResponse(401, { detail: "Unauthorized" }));
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(apiClient("/me")).rejects.toBeInstanceOf(ApiError);

    // tokens should be cleared after failed refresh
    const { getAccessToken } = await import("../auth/tokenStore");
    expect(getAccessToken()).toBeNull();
  });
});
