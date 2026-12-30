import { renderHook, waitFor, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockListRecurring = vi.fn();
const mockListDue = vi.fn();
vi.mock("../../api/recurringExpenses", () => ({
  listRecurring: (...a: unknown[]) => mockListRecurring(...a),
  listDueRecurring: (...a: unknown[]) => mockListDue(...a),
}));

import { useRecurring } from "./useRecurring";

describe("useRecurring", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListRecurring.mockResolvedValue([{ id: 1, name: "A" }]);
    mockListDue.mockResolvedValue([{ id: 1, name: "A", due_on: "2026-12-01" }]);
  });

  it("loads templates and due items", async () => {
    const { result } = renderHook(() => useRecurring());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.templates).toHaveLength(1);
    expect(result.current.due).toHaveLength(1);
  });

  it("reloads when a transaction-created event fires", async () => {
    const { result } = renderHook(() => useRecurring());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mockListDue).toHaveBeenCalledTimes(1);

    act(() => {
      window.dispatchEvent(new Event("transaction-created"));
    });

    await waitFor(() => expect(mockListDue).toHaveBeenCalledTimes(2));
  });
});
