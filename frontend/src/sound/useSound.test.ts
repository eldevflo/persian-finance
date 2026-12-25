import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

// ── Mock howler — use vi.hoisted so the factory can reference the mock fns ──
const { mockHowlPlay, mockHowlConstructor } = vi.hoisted(() => {
  const mockHowlPlay = vi.fn();
  const mockHowlConstructor = vi.fn(() => ({ play: mockHowlPlay }));
  return { mockHowlPlay, mockHowlConstructor };
});

vi.mock("howler", () => ({
  Howl: mockHowlConstructor,
}));

// We import AFTER the mock is declared
import { useSound } from "./useSound";

const STORAGE_KEY = "finance-sound";

describe("useSound", () => {
  beforeEach(() => {
    // Reset localStorage and mocks before each test
    localStorage.clear();
    mockHowlPlay.mockClear();
    mockHowlConstructor.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("does_not_play_when_muted — pref OFF (default) prevents Howl.play", async () => {
    // Default: no localStorage key set → soundEnabled is false (OFF/muted)
    localStorage.removeItem(STORAGE_KEY);

    const { result } = renderHook(() => useSound());
    await act(async () => {
      result.current.play("success");
    });

    expect(mockHowlPlay).not.toHaveBeenCalled();
  });

  it("does_not_play_when_muted — explicit 'off' in localStorage prevents play", async () => {
    localStorage.setItem(STORAGE_KEY, "off");

    const { result } = renderHook(() => useSound());
    await act(async () => {
      result.current.play("add");
    });

    expect(mockHowlPlay).not.toHaveBeenCalled();
  });

  it("plays_when_enabled — pref ON allows Howl.play to be called", async () => {
    localStorage.setItem(STORAGE_KEY, "on");

    const { result } = renderHook(() => useSound());
    await act(async () => {
      result.current.play("success");
    });

    expect(mockHowlPlay).toHaveBeenCalled();
  });

  it("plays_when_enabled — 'add' cue fires when sound is on", async () => {
    localStorage.setItem(STORAGE_KEY, "on");

    const { result } = renderHook(() => useSound());
    await act(async () => {
      result.current.play("add");
    });

    expect(mockHowlPlay).toHaveBeenCalled();
  });

  it("plays_when_enabled — 'toggle' cue fires when sound is on", async () => {
    localStorage.setItem(STORAGE_KEY, "on");

    const { result } = renderHook(() => useSound());
    await act(async () => {
      result.current.play("toggle");
    });

    expect(mockHowlPlay).toHaveBeenCalled();
  });

  it("reads preference at play time — toggling localStorage mid-session takes effect immediately", async () => {
    // Start with sound OFF
    localStorage.setItem(STORAGE_KEY, "off");

    const { result } = renderHook(() => useSound());
    await act(async () => {
      result.current.play("success");
    });
    expect(mockHowlPlay).not.toHaveBeenCalled();

    // Now turn sound ON directly in localStorage (simulates Settings toggle)
    localStorage.setItem(STORAGE_KEY, "on");

    await act(async () => {
      result.current.play("success");
    });
    expect(mockHowlPlay).toHaveBeenCalled();
  });
});
