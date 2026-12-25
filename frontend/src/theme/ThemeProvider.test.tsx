import { render, act } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { ThemeProvider, type Theme } from "./ThemeProvider";
import { useTheme } from "./useTheme";

// Helper component to call setTheme and expose resolved
function ThemeConsumer({
  onRender,
}: {
  onRender: (val: { theme: Theme; resolved: string; setTheme: (t: Theme) => void }) => void;
}) {
  const { theme, resolved, setTheme } = useTheme();
  onRender({ theme, resolved, setTheme });
  return null;
}

describe("ThemeProvider", () => {
  beforeEach(() => {
    // Reset data-theme before each test
    document.documentElement.removeAttribute("data-theme");
    localStorage.clear();
  });

  afterEach(() => {
    document.documentElement.removeAttribute("data-theme");
    localStorage.clear();
  });

  it("sets_data_theme_attribute_when_dark_selected", () => {
    let capturedSetTheme: ((t: Theme) => void) | undefined;

    render(
      <ThemeProvider>
        <ThemeConsumer
          onRender={({ setTheme }) => {
            capturedSetTheme = setTheme;
          }}
        />
      </ThemeProvider>
    );

    act(() => {
      capturedSetTheme!("dark");
    });

    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });

  it("respects_system_preference_when_system", () => {
    // Mock matchMedia to return dark preference
    const mockMatchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-color-scheme: dark)",
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: mockMatchMedia,
    });

    let capturedResolved: string | undefined;
    let capturedTheme: string | undefined;

    render(
      <ThemeProvider defaultTheme="system">
        <ThemeConsumer
          onRender={({ theme, resolved }) => {
            capturedTheme = theme;
            capturedResolved = resolved;
          }}
        />
      </ThemeProvider>
    );

    expect(capturedTheme).toBe("system");
    expect(capturedResolved).toBe("dark");
  });
});
