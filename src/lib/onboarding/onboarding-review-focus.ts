import type { ReviewTabId } from './onboarding-review-tabs';

export type ReviewFocusTarget = {
  tab: ReviewTabId;
  field?: 'email' | 'password';
};

export const OWNER_ACCOUNT_LAUNCH_REVIEW_FOCUS: ReviewFocusTarget = {
  tab: 'account',
  field: 'email',
};

export function reviewFieldElementId(field: ReviewFocusTarget['field']): string | undefined {
  if (field === 'email') return 'review-owner-email';
  if (field === 'password') return 'review-owner-password';
  return undefined;
}