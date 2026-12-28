import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";
import { Field, Input } from "../components/Input";
import MascotStage from "../components/MascotStage";
import mascotPlanning from "../assets/mascot/moneo-goal-reached-cutout.png";
import mascotSaving from "../assets/mascot/moneo-overspent-cutout.png";

type Step = "phone" | "code";

export default function OtpLogin() {
  const { t } = useTranslation();
  const { requestOtp, verifyOtp } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!phone.trim()) {
      setError(t("auth.otp.phone_required"));
      return;
    }
    setLoading(true);
    try {
      await requestOtp({ phone });
      setStep("code");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(
          typeof err.detail === "string"
            ? err.detail
            : t("auth.otp.error_generic"),
        );
      } else {
        setError(t("auth.otp.error_generic"));
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!code.trim()) {
      setError(t("auth.otp.code_required"));
      return;
    }
    setLoading(true);
    try {
      await verifyOtp({ phone, code });
      navigate("/");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(
          typeof err.detail === "string"
            ? err.detail
            : t("auth.otp.error_generic"),
        );
      } else {
        setError(t("auth.otp.error_generic"));
      }
    } finally {
      setLoading(false);
    }
  }

  const isCodeStep = step === "code";

  return (
    <MascotStage
      mascotSrc={isCodeStep ? mascotSaving : mascotPlanning}
      mascotAlt={isCodeStep ? "داینو در حال ذخیره" : "داینو در حال برنامه‌ریزی"}
      bubbleText={isCodeStep ? "کد رو برات فرستادم 📱" : "با شماره‌ات وارد شو"}
      bubbleSubtext={isCodeStep ? "کد پیامک‌شده رو وارد کن" : undefined}
    >
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          {t("auth.otp.title")}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {isCodeStep ? t("auth.otp.sent_hint") : "شماره‌ات رو وارد کن"}
        </p>
      </div>

      {step === "phone" ? (
        <form
          onSubmit={handleRequestOtp}
          className="flex flex-col gap-4"
          noValidate
        >
          <Field label={t("auth.otp.phone")} htmlFor="otp-phone">
            <Input
              id="otp-phone"
              data-testid="phone-input"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              className="text-right"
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
            data-testid="request-btn"
            disabled={loading}
            className="text-white rounded-3xl py-3 font-bold text-base hover:opacity-95 active:scale-[0.99] transition disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background: "var(--color-tangerine)",
              boxShadow: "0 16px 30px -10px rgba(255, 122, 26, 0.5)",
            }}
          >
            {loading ? t("auth.otp.requesting") : t("auth.otp.request_btn")}
          </button>
        </form>
      ) : (
        <form
          onSubmit={handleVerifyOtp}
          className="flex flex-col gap-4"
          noValidate
        >
          <Field label={t("auth.otp.code")} htmlFor="otp-code">
            <Input
              id="otp-code"
              data-testid="code-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              className="text-center tracking-widest"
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
            data-testid="verify-btn"
            disabled={loading}
            className="aurora glow text-white rounded-3xl py-3 font-bold text-base hover:opacity-95 active:scale-[0.99] transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? t("auth.otp.verifying") : t("auth.otp.verify_btn")}
          </button>
        </form>
      )}

      <div className="text-center text-sm text-muted mt-auto">
        <Link to="/login" className="text-accent hover:underline font-semibold">
          {t("auth.otp.login_link")}
        </Link>
      </div>
    </MascotStage>
  );
}
