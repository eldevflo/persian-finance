import { Outlet } from "react-router-dom";

/**
 * Thin wrapper that just renders nested routes.
 * Onboarding is now only triggered by the register flow (Register.tsx
 * navigates directly to /onboarding), so sign-in must never redirect here.
 */
export default function RequireOnboarded() {
  return <Outlet />;
}
