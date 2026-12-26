import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";

export default function Login() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login({ identifier, password });
      navigate("/");
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.status === 401 || err.status === 400)
      ) {
        setError(t("auth.login.error_invalid"));
      } else {
        setError(t("auth.login.error_generic"));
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
          {t("auth.login.title")}
        </h1>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4"
          noValidate
        >
          <div className="flex flex-col gap-1">
            <label htmlFor="identifier" className="text-sm text-foreground">
              {t("auth.login.identifier")}
            </label>
            <input
              id="identifier"
              data-testid="identifier-input"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
              className="rounded-xl border border-border bg-background/60 px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-accent text-right"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="password" className="text-sm text-foreground">
              {t("auth.login.password")}
            </label>
            <input
              id="password"
              data-testid="password-input"
              type="password"
              autoComplete="current-password"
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
            {loading ? t("auth.login.loading") : t("auth.login.submit")}
          </button>
        </form>

        <div className="flex flex-col gap-2 text-center text-sm text-muted">
          <Link to="/otp" className="text-accent hover:underline">
            {t("auth.login.otp_link")}
          </Link>
          <span>
            {t("auth.login.register_prompt")}{" "}
            <Link
              to="/register"
              className="text-accent hover:underline font-semibold"
            >
              {t("auth.login.register_link")}
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
}
