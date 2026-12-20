import type { OnboardingState } from './types';

const CREDENTIAL_KEYS: (keyof OnboardingState)[] = [
  'password',
  'accessToken',
  'refreshToken',
  'email',
  'pendingOwnerEmail',
  'ownerEmailRegistration',
  'ownerEmailUseExistingAccount',
];

function onlyCredentialFieldsChanged(prev: OnboardingState, next: OnboardingState): boolean {
  const allKeys = new Set([
    ...Object.keys(prev),
    ...Object.keys(next),
  ]) as Set<keyof OnboardingState>;
  for (const key of allKeys) {
    if (prev[key] === next[key]) continue;
    if (!CREDENTIAL_KEYS.includes(key)) return false;
  }
  return true;
}

/** After the user edits answers on the final review screen, Check my answers must run again before launch. */
export function invalidateCompletedAnswerReview(
  wasCompleted: boolean,
  prev: OnboardingState,
  next: OnboardingState
): OnboardingState {
  if (!wasCompleted) return next;
  if (onlyCredentialFieldsChanged(prev, next)) return next;
  return {
    ...next,
    answerReview: { proposals: [], decisions: {}, completed: false },
  };
}