import { useTranslation } from "react-i18next";
import { useAuth } from "../auth/useAuth";
import { useTheme } from "../theme/useTheme";
import { patchMe } from "../api/auth";
import { CURRENCIES } from "../lib/currency";
import type { CurrencyCode } from "../lib/currency";
import type { Theme } from "../theme/ThemeProvider";
import { useSoundPref } from "../sound/useSoundPref";
import ManageCategories from "../features/categories/ManageCategories";
import { Combobox } from "../components/Combobox";

const THEME_OPTIONS: { value: Theme; label: string }[] = [
  { value: "light", label: "روشن" },
  { value: "dark", label: "تاریک" },
  { value: "system", label: "سیستم" },
];

const CURRENCY_OPTIONS: { value: CurrencyCode; label: string }[] = [
  { value: "IRR", label: `ریال (IRR)` },
  { value: "TOMAN", label: `تومان (TOMAN)` },
  { value: "CAD", label: `دلار کانادا (CAD)` },
  { value: "USD", label: `دلار (USD)` },
];

export default function Settings() {
  const { t } = useTranslation();
  const { user, setUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { soundEnabled, setSound } = useSoundPref();

  async function handleCurrencyChange(currency: CurrencyCode) {
    try {
      const updated = await patchMe({ currency });
      setUser(updated);
    } catch {
      // silent — could add a toast in the future
    }
  }

  return (
    <div className="flex flex-col gap-6 px-4 py-6 max-w-lg mx-auto" dir="rtl">
      <h1 className="text-2xl font-bold text-foreground">
        {t("settings.title")}
      </h1>

      {/* ── Currency ──────────────────────────────────────────────────── */}
      <section className="glass flex flex-col gap-3 rounded-3xl p-4">
        <h2 className="font-semibold text-foreground">
          {t("settings.currency.title")}
        </h2>
        <p className="text-sm text-muted">
          {t("settings.currency.description")}
        </p>
        <Combobox
          data-testid="currency-select"
          options={CURRENCY_OPTIONS}
          value={user?.currency ?? "IRR"}
          onChange={(v) => handleCurrencyChange(v as CurrencyCode)}
          strict
        />
        {user?.currency && (
          <p className="text-xs text-muted">
            {t("settings.currency.current")}:{" "}
            <strong>{CURRENCIES[user.currency].label}</strong>
          </p>
        )}
      </section>

      {/* ── Theme ─────────────────────────────────────────────────────── */}
      <section className="glass flex flex-col gap-3 rounded-3xl p-4">
        <h2 className="font-semibold text-foreground">
          {t("settings.theme.title")}
        </h2>
        <div className="flex gap-2">
          {THEME_OPTIONS.map(({ value, label }) => (
            <button
              key={value}
              data-testid={`theme-${value}`}
              onClick={() => setTheme(value)}
              className={`flex-1 py-2 rounded-xl text-sm font-medium border transition-colors ${
                theme === value
                  ? "aurora text-white border-transparent"
                  : "bg-background/60 text-muted border-border"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* ── Sound ─────────────────────────────────────────────────────── */}
      <section className="glass flex flex-col gap-3 rounded-3xl p-4">
        <h2 className="font-semibold text-foreground">
          {t("settings.sound.title")}
        </h2>
        <div className="flex items-center justify-between">
          <span className="text-sm text-foreground">
            {soundEnabled
              ? t("settings.sound.enabled")
              : t("settings.sound.disabled")}
          </span>
          <button
            data-testid="sound-toggle"
            onClick={() => setSound(!soundEnabled)}
            className={`w-12 h-6 rounded-full relative transition-colors ${
              soundEnabled ? "aurora" : "bg-border"
            }`}
            role="switch"
            aria-checked={soundEnabled}
          >
            <span
              className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                soundEnabled ? "translate-x-6" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>
      </section>

      {/* ── Language ──────────────────────────────────────────────────── */}
      <section className="glass flex flex-col gap-3 rounded-3xl p-4">
        <h2 className="font-semibold text-foreground">
          {t("settings.language.title")}
        </h2>
        <div className="flex items-center gap-2">
          <span className="text-sm text-foreground">
            {t("settings.language.current")}
          </span>
          <span className="text-sm font-medium text-accent px-2 py-0.5 rounded-lg bg-accent/10">
            {t("settings.language.persian")}
          </span>
        </div>
        <p className="text-xs text-muted">{t("settings.language.note")}</p>
      </section>

      {/* ── Manage Categories ─────────────────────────────────────────── */}
      <section className="glass flex flex-col gap-3 rounded-3xl p-4">
        <h2 className="font-semibold text-foreground">
          {t("settings.categories.title")}
        </h2>
        <ManageCategories />
      </section>

      {/* ── Account ───────────────────────────────────────────────────── */}
      <section className="glass flex flex-col gap-3 rounded-3xl p-4">
        <h2 className="font-semibold text-foreground">
          {t("settings.account.title")}
        </h2>
        <button
          data-testid="logout-button"
          onClick={() => logout()}
          className="w-full py-2.5 rounded-xl text-sm font-semibold border border-negative/40 text-negative bg-negative/5 transition-colors hover:bg-negative/10"
        >
          {t("settings.account.logout")}
        </button>
      </section>
    </div>
  );
}
