import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";
import { Field, Input } from "../components/Input";
import MascotStage from "../components/MascotStage";
import mascotWelcome from "../assets/mascot/moneo-goal-reached-cutout.png";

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

    if (!identifier.trim()) {
      setError(t("auth.login.identifier_required"));
      return;
    }
    if (!password) {
      setError(t("auth.login.password_required"));
      return;
    }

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
    <MascotStage
      mascotSrc={mascotWelcome}
      mascotAlt="داینو خوش‌آمدگو"
      bubbleText="!سلام، خوش برگشتی"
      bubbleSubtext="بزن بریم سراغ حساب و کتاب"
    >
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          {t("auth.login.title")}
        </h1>
        <p className="mt-1 text-sm text-muted">به حسابت وارد شو</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <Field label={t("auth.login.identifier")} htmlFor="identifier">
          <Input
            id="identifier"
            data-testid="identifier-input"
            type="text"
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
            className="text-right"
          />
        </Field>

        <Field label={t("auth.login.password")} htmlFor="password">
          <Input
            id="password"
            data-testid="password-input"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </Field>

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
          className="aurora glow text-white rounded-3xl py-3 font-bold text-base hover:opacity-95 active:scale-[0.99] transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? t("auth.login.loading") : t("auth.login.submit")}
        </button>
      </form>

      <div className="flex flex-col gap-2.5 text-center text-sm text-muted mt-auto">
        <Link to="/otp" className="text-accent hover:underline font-semibold">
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
    </MascotStage>
  );
}
