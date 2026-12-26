import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

/**
 * Onboarding wizard shell — full-screen, no AppShell/bottom-nav.
 * An already-onboarded user who lands here is bounced to /.
 * The wizard steps are wired in Task 7.
 */
export default function Onboarding() {
  const { user } = useAuth();

  if (user?.onboarding_completed) {
    return <Navigate to="/" replace />;
  }

  return (
    <div
      dir="rtl"
      lang="fa"
      className="relative min-h-screen bg-background flex items-center justify-center px-4 overflow-hidden"
      data-testid="onboarding-page"
    >
      <div className="app-glow" aria-hidden="true" />
      <div className="glass relative z-10 w-full max-w-sm rounded-3xl p-8 flex flex-col gap-6 items-center">
        <div
          className="aurora glow h-14 w-14 rounded-3xl"
          aria-hidden="true"
        />
        <span className="text-lg font-bold text-foreground">دخل و خرج</span>
        <p className="text-muted text-sm text-center">در حال بارگذاری راه‌اندازی…</p>
      </div>
    </div>
  );
}
