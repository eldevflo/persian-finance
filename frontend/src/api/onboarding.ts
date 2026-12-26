import { apiClient } from "./client";
import type { OnboardingBody, IncomeSyncBody, UserOut } from "./types";

/** Submit first-run onboarding: monthly income + chosen categories. Returns updated user. */
export function postOnboarding(body: OnboardingBody): Promise<UserOut> {
  return apiClient<UserOut>("/onboarding", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Sync the monthly income transaction for a given month. Returns updated user. */
export function syncIncome(body: IncomeSyncBody): Promise<UserOut> {
  return apiClient<UserOut>("/me/income/sync", {
    method: "POST",
    body: JSON.stringify(body),
  });
}
