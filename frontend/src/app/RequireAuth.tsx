import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

/**
 * Guards protected routes.
 * - While session is restoring (loading=true): render a lightweight spinner
 *   rather than bouncing to /login (avoids flash-of-redirect on page refresh).
 * - Unauthenticated: redirect to /login.
 * - Authenticated: render nested routes via <Outlet />.
 */
export default function RequireAuth() {
  const { isAuthenticated, loading } = useAuth();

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

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
