import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";
import { Field, Input } from "../components/Input";
import MascotStage from "../components/MascotStage";
import mascotGoalReached from "../assets/mascot/moneo-goal-reached-cutout.png";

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

    if (!email.trim() && !phone.trim()) {
      setError(t("auth.register.identifier_required"));
      return;
    }
    if (!password) {
      setError(t("auth.register.password_required"));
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
      navigate("/onboarding");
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
    <MascotStage
      mascotSrc={mascotGoalReached}
      mascotAlt="داینو جشن می‌گیرد"
      bubbleText="!بزن بریم 🎉"
      bubbleSubtext="شروع سفر مالیِ تو"
    >
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          {t("auth.register.title")}
        </h1>
        <p className="mt-1 text-sm text-muted">یه حساب برای خودت بساز</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
        noValidate
      >
        <Field label={t("auth.register.display_name")} htmlFor="reg-display-name">
          <Input
            id="reg-display-name"
            data-testid="display-name-input"
            type="text"
            autoComplete="name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="text-right"
          />
        </Field>

        <Field label={t("auth.register.phone")} htmlFor="reg-phone">
          <Input
            id="reg-phone"
            data-testid="phone-input"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="text-right"
          />
        </Field>

        <Field label={t("auth.register.email")} htmlFor="reg-email">
          <Input
            id="reg-email"
            data-testid="email-input"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="text-right"
          />
        </Field>

        <Field label={t("auth.register.password")} htmlFor="reg-password">
          <Input
            id="reg-password"
            data-testid="password-input"
            type="password"
            autoComplete="new-password"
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
          {loading ? t("auth.register.loading") : t("auth.register.submit")}
        </button>
      </form>

      <div className="text-center text-sm text-muted mt-auto">
        {t("auth.register.login_prompt")}{" "}
        <Link to="/login" className="text-accent hover:underline font-semibold">
          {t("auth.register.login_link")}
        </Link>
      </div>
    </MascotStage>
  );
}
