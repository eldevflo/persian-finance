import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";

export default function Register() {
  const { t } = useTranslation();
  const { register } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email && !phone) {
      setError(t("auth.register.identifier_required"));
      return;
    }

    setLoading(true);
    try {
      await register({
        password,
        ...(email ? { email } : {}),
        ...(phone ? { phone } : {}),
        ...(displayName ? { display_name: displayName } : {}),
      });
      navigate("/");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(
          typeof err.detail === "string"
            ? err.detail
            : t("auth.register.error_generic"),
        );
      } else {
        setError(t("auth.register.error_generic"));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      dir="rtl"
      lang="fa"
      className="relative min-h-screen bg-background flex items-center justify-center px-4 overflow-hidden"
    >
      <div className="app-glow" aria-hidden="true" />
      <div className="glass relative z-10 w-full max-w-sm rounded-3xl p-8 flex flex-col gap-6">
        <div className="flex flex-col items-center gap-2">
          <div
            className="aurora glow h-14 w-14 rounded-3xl"
            aria-hidden="true"
          />
          <span className="text-lg font-bold text-foreground">دخل و خرج</span>
        </div>
        <h1 className="text-xl font-bold text-foreground text-center">
          {t("auth.register.title")}
        </h1>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4"
          noValidate
        >
          <div className="flex flex-col gap-1">
            <label htmlFor="reg-email" className="text-sm text-foreground">
              {t("auth.register.email")}
            </label>
            <input
              id="reg-email"
              data-testid="email-input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-xl border border-border bg-background/60 px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-accent text-right"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="reg-phone" className="text-sm text-foreground">
              {t("auth.register.phone")}
            </label>
            <input
              id="reg-phone"
              data-testid="phone-input"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="rounded-xl border border-border bg-background/60 px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-accent text-right"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="reg-display-name"
              className="text-sm text-foreground"
            >
              {t("auth.register.display_name")}
            </label>
            <input
              id="reg-display-name"
              data-testid="display-name-input"
              type="text"
              autoComplete="name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="rounded-xl border border-border bg-background/60 px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-accent text-right"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="reg-password" className="text-sm text-foreground">
              {t("auth.register.password")}
            </label>
            <input
              id="reg-password"
              data-testid="password-input"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="rounded-xl border border-border bg-background/60 px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          {error && (
            <p
              data-testid="error-message"
              role="alert"
              className="text-sm text-negative text-right"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            data-testid="submit-btn"
            disabled={loading}
            className="aurora glow text-white rounded-3xl py-2.5 font-semibold hover:opacity-95 active:scale-[0.99] transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? t("auth.register.loading") : t("auth.register.submit")}
          </button>
        </form>

        <div className="text-center text-sm text-muted">
          {t("auth.register.login_prompt")}{" "}
          <Link
            to="/login"
            className="text-accent hover:underline font-semibold"
          >
            {t("auth.register.login_link")}
          </Link>
        </div>
      </div>
    </div>
  );
}
