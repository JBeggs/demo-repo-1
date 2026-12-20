import { httpStatusFromBackendErrorMessage } from './backend-http';
import { PublishAuthError } from './publish-auth';
import { OnboardingDraftSaveError } from './onboarding-draft-store';

export function onboardingProgressFailureMessage(
  err: unknown,
  fallback: string
): string {
  if (err instanceof OnboardingDraftSaveError && err.message.trim()) {
    return err.message.trim();
  }
  if (err instanceof PublishAuthError && err.message.trim()) {
    return err.message.trim();
  }
  if (err instanceof Error && err.message.trim()) {
    return err.message.trim();
  }
  return fallback;
}

export function onboardingProgressFailureStatus(
  err: unknown,
  fallbackStatus: number
): number {
  if (err instanceof PublishAuthError) {
    return err.status;
  }
  if (err instanceof OnboardingDraftSaveError) {
    return 400;
  }
  if (err instanceof Error && err.message.startsWith('Backend returned ')) {
    return httpStatusFromBackendErrorMessage(err.message);
  }
  return fallbackStatus;
}