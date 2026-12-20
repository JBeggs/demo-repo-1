import { isFeatureConsentPhaseComplete } from '@/lib/commerce/feature-consent';
import type { OnboardingState } from './types';

const ANSWER_REVIEW_ENTRY_PHASES = new Set<OnboardingState['phase']>([
  'open_chat',
  'review',
  'answer_review',
  'complete',
]);

/** Answer review / check-my-answers entry after optional extras & feature consent are done. */
export function onboardingAnswerReviewEntryAllowed(state: OnboardingState): boolean {
  if (!isFeatureConsentPhaseComplete(state)) return false;
  return ANSWER_REVIEW_ENTRY_PHASES.has(state.phase);
}