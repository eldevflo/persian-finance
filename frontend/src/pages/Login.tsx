import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";
import loginIllustration from "../assets/login-illustration.png";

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
      className="min-h-screen bg-background flex justify-center"
    >
      <div className="relative w-full max-w-md min-h-screen flex flex-col">
        {/* Illustration panel */}
        <div
          className="flex h-[46vh] shrink-0 items-end justify-center overflow-hidden"
          style={{ backgroundColor: "#2330E8" }}
        >
          <img
            src={loginIllustration}
            alt="دخل و خرج"
            className="h-full w-auto max-w-full object-contain"
          />
        </div>

        {/* Card */}
        <div className="relative z-10 -mt-6 flex flex-1 flex-col gap-6 rounded-t-[2.5rem] bg-card px-6 pb-10 pt-8 shadow-lg">
          <h1 className="text-2xl font-bold text-foreground">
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

          <div className="mt-auto flex flex-col gap-2 text-center text-sm text-muted">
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
    </div>
  );
}
