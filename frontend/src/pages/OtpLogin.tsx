import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { MessageSquareText, ShieldCheck } from "lucide-react";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";
import { Field, Input } from "../components/Input";
import { prefersReducedMotion } from "../motion/presets";

type Step = "phone" | "code";

/**
 * Animated OTP motif shown at the top of the auth card.
 * Conveys the OTP flow: an aurora badge gently floats while signal rings
 * pulse outward (a code travelling to the phone); on the verify step the
 * icon swaps from "message" to "shield check" to signal verification.
 * Collapses to a static badge under prefers-reduced-motion.
 */
function OtpBadge({ verifying }: { verifying: boolean }) {
  const reduced = prefersReducedMotion();
  const Icon = verifying ? ShieldCheck : MessageSquareText;

  if (reduced) {
    return (
      <div
        className="aurora glow grid h-14 w-14 place-items-center rounded-3xl text-white"
        aria-hidden="true"
      >
        <Icon className="h-7 w-7" strokeWidth={2} />
      </div>
    );
  }

  return (
    <div
      className="relative grid h-16 w-16 place-items-center"
      aria-hidden="true"
    >
      {[0, 1].map((i) => (
        <motion.span
          key={i}
          className="absolute inset-0 rounded-[1.4rem] border"
          style={{ borderColor: "var(--color-accent)" }}
          initial={{ opacity: 0.45, scale: 0.85 }}
          animate={{ opacity: 0, scale: 1.55 }}
          transition={{
            duration: 2.2,
            repeat: Infinity,
            ease: "easeOut",
            delay: i * 1.1,
          }}
        />
      ))}
      <motion.div
        className="aurora glow relative grid h-14 w-14 place-items-center rounded-3xl text-white"
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={verifying ? "verify" : "send"}
            initial={{ opacity: 0, scale: 0.6, rotate: -12 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.6, rotate: 12 }}
            transition={{ type: "spring", stiffness: 500, damping: 28 }}
          >
            <Icon className="h-7 w-7" strokeWidth={2} />
          </motion.span>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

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

  return (
    <div
      dir="rtl"
      lang="fa"
      className="relative min-h-screen bg-background flex items-center justify-center px-4 overflow-hidden"
    >
      <div className="app-glow" aria-hidden="true" />
      <div className="glass relative z-10 w-full max-w-sm rounded-3xl p-8 flex flex-col gap-6">
        <div className="flex flex-col items-center gap-2">
          <OtpBadge verifying={step === "code"} />
          <span className="text-lg font-bold text-foreground">دخل و خرج</span>
        </div>
        <h1 className="text-xl font-bold text-foreground text-center">
          {t("auth.otp.title")}
        </h1>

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
              className="aurora glow text-white rounded-3xl py-2.5 font-semibold hover:opacity-95 active:scale-[0.99] transition disabled:opacity-50 disabled:cursor-not-allowed"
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
            <p className="text-sm text-muted text-right">
              {t("auth.otp.sent_hint")}
            </p>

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
              className="aurora glow text-white rounded-3xl py-2.5 font-semibold hover:opacity-95 active:scale-[0.99] transition disabled:opacity-50 disabled:cursor-not-allowed"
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
