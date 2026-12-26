import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

/**
 * Guards routes that require completed onboarding.
 * - While session is restoring (loading=true): render a lightweight spinner
 *   to avoid a flash-of-redirect on page refresh.
 * - Authenticated but onboarding not completed: redirect to /onboarding.
 * - Onboarding completed: render nested routes via <Outlet />.
 */
export default function RequireOnboarded() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        dir="rtl"
        lang="fa"
        className="min-h-screen bg-background flex items-center justify-center"
        aria-label="در حال بارگذاری"
      >
        <div className="w-10 h-10 rounded-full border-4 border-accent border-t-transparent animate-spin" />
      </div>
    );
  }

  if (user && !user.onboarding_completed) {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
}
