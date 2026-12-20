import { OnboardingGenerationError } from './onboarding-generation-error';
import { showDebugErrorsEnabled } from './show-debug-errors';

export const ONBOARDING_CHAT_GENERIC_ERROR = 'Chat failed. Please try again.';

/** User-visible `error` field for POST /api/onboarding/chat failures. */
export function onboardingChatApiErrorMessage(classified: OnboardingGenerationError): string {
  if (!showDebugErrorsEnabled()) return ONBOARDING_CHAT_GENERIC_ERROR;
  if (classified.code === 'ai_not_configured') return 'AI_API_KEY is not configured';
  const msg = classified.message?.trim();
  return msg || ONBOARDING_CHAT_GENERIC_ERROR;
}