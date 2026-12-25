import { useThemeContext } from "./ThemeProvider";

/**
 * useTheme – returns { theme, setTheme, resolved }
 *
 * theme    – the stored preference: "light" | "dark" | "system"
 * setTheme – update the preference (persisted to localStorage)
 * resolved – the actual applied theme: "light" | "dark"
 */
export function useTheme() {
  return useThemeContext();
}
