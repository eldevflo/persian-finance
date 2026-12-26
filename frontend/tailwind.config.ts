import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  // Drive dark mode via data-theme="dark" on <html> (set by ThemeProvider)
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        // Surface tokens
        background: "var(--color-background)",
        foreground: "var(--color-foreground)",
        muted: "var(--color-muted)",
        card: "var(--color-card)",
        border: "var(--color-border)",
        // Semantic accent palette
        accent: "var(--color-accent)",
        positive: "var(--color-positive)",
        negative: "var(--color-negative)",
        "accent-blue": "var(--color-accent-blue)",
        "accent-yellow": "var(--color-accent-yellow)",
        "accent-pink": "var(--color-accent-pink)",
        tangerine: "var(--color-tangerine)",
      },
      borderRadius: {
        xl: "var(--radius-xl, 1.5rem)",
        "2xl": "var(--radius-2xl, 2rem)",
        "3xl": "var(--radius-3xl, 2rem)",
      },
      boxShadow: {
        sm: "var(--shadow-sm)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
      },
      fontFamily: {
        sans: ["Vazirmatn Variable", "Vazirmatn", "Segoe UI", "Tahoma", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
