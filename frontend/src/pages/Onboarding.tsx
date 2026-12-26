import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import OnboardingWizard from "../features/onboarding/OnboardingWizard";

/**
 * Onboarding wizard shell — full-screen, no AppShell/bottom-nav.
 * An already-onboarded user who lands here is bounced to /.
 */
export default function Onboarding() {
  const { user } = useAuth();

  if (user?.onboarding_completed) {
    return <Navigate to="/" replace />;
  }

  return <OnboardingWizard />;
}
