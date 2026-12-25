import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";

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
    setLoading(true);
    try {
      await requestOtp({ phone });
      setStep("code");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(typeof err.detail === "string" ? err.detail : t("auth.otp.error_generic"));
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
    setLoading(true);
    try {
      await verifyOtp({ phone, code });
      navigate("/");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(typeof err.detail === "string" ? err.detail : t("auth.otp.error_generic"));
      } else {
        setError(t("auth.otp.error_generic"));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      dir="rtl"
      lang="fa"
      className="min-h-screen bg-background flex items-center justify-center px-4"
    >
      <div className="w-full max-w-sm bg-card rounded-2xl shadow-md p-8 flex flex-col gap-6">
        <h1 className="text-2xl font-bold text-foreground text-center">
          {t("auth.otp.title")}
        </h1>

        {step === "phone" ? (
          <form onSubmit={handleRequestOtp} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col gap-1">
              <label htmlFor="otp-phone" className="text-sm text-foreground">
                {t("auth.otp.phone")}
              </label>
              <input
                id="otp-phone"
                data-testid="phone-input"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="rounded-xl border border-muted bg-background px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-accent text-right"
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
              data-testid="request-btn"
              disabled={loading}
              className="bg-accent text-white rounded-xl py-2 font-semibold hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? t("auth.otp.requesting") : t("auth.otp.request_btn")}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4" noValidate>
            <p className="text-sm text-muted text-right">{t("auth.otp.sent_hint")}</p>

            <div className="flex flex-col gap-1">
              <label htmlFor="otp-code" className="text-sm text-foreground">
                {t("auth.otp.code")}
              </label>
              <input
                id="otp-code"
                data-testid="code-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                className="rounded-xl border border-muted bg-background px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-accent text-center tracking-widest"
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
              data-testid="verify-btn"
              disabled={loading}
              className="bg-accent text-white rounded-xl py-2 font-semibold hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? t("auth.otp.verifying") : t("auth.otp.verify_btn")}
            </button>
          </form>
        )}

        <div className="text-center text-sm text-muted">
          <Link to="/login" className="text-accent hover:underline">
            {t("auth.otp.login_link")}
          </Link>
        </div>
      </div>
    </div>
  );
}
