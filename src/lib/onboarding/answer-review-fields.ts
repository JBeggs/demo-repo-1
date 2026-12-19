import type { OnboardingState } from './types';

/** Scalar free-text answers the review may correct (and that typos get propagated into). */
export const ANSWER_TEXT_FIELDS = [
  'companyName',
  'whatYouSell',
  'description',
  'targetCustomers',
  'toneOfVoice',
  'uniqueSellingPoints',
  'serviceArea',
  'openingHours',
  'primaryCta',
  'addressLine',
] as const;
export type AnswerTextField = (typeof ANSWER_TEXT_FIELDS)[number];

const OTHER_FIELDS = ['email', 'contactEmail', 'contactPhone'] as const;
const SOCIAL_KEYS = ['instagram', 'facebook', 'twitter', 'linkedin', 'tiktok', 'website'] as const;
const PAGE_KEYS = ['about', 'contact', 'shop'] as const;

export function isAnswerTextField(field: string): field is AnswerTextField {
  return (ANSWER_TEXT_FIELDS as readonly string[]).includes(field);
}

/** Every field path the answer review is allowed to propose a change for. */
export function isAnswerReviewField(field: string): boolean {
  if (isAnswerTextField(field)) return true;
  if ((OTHER_FIELDS as readonly string[]).includes(field)) return true;
  if (field.startsWith('social.')) return (SOCIAL_KEYS as readonly string[]).includes(field.slice(7));
  if (field.startsWith('pageContent.')) return (PAGE_KEYS as readonly string[]).includes(field.slice(12));
  return field === 'featureConsent' || field.startsWith('featureConsent.');
}

/** The value currently stored for a review field, as the string the proposal compares against. */
export function answerReviewFieldValue(state: OnboardingState, field: string): string {
  if (isAnswerTextField(field)) return state[field]?.trim() ?? '';
  if (field === 'email' || field === 'contactEmail' || field === 'contactPhone') {
    return state[field]?.trim() ?? '';
  }
  if (field.startsWith('social.')) {
    const key = field.slice(7) as (typeof SOCIAL_KEYS)[number];
    return state.social?.[key]?.trim() ?? '';
  }
  if (field.startsWith('pageContent.')) {
    const hero = state.pageContent?.[field.slice(12) as (typeof PAGE_KEYS)[number]];
    return hero ? JSON.stringify(hero) : '';
  }
  return '';
}
