import type { OnboardingState } from './types';
import type { AnswerFixProposal } from './onboarding-answer-review-types';
import {
  parseEmailInput,
  parseSaPhoneInput,
} from './onboarding-field-validation';
import { isFeatureConsentPhaseComplete } from '@/lib/commerce/feature-consent';
import { featuresOfferedInOnboarding } from '@/lib/commerce/feature-consent';

export type ReviewTabId =
  | 'business'
  | 'brand'
  | 'contact'
  | 'account'
  | 'pages'
  | 'products'
  | 'features'
  | 'plan';

export const REVIEW_TAB_ORDER: ReviewTabId[] = [
  'business',
  'brand',
  'contact',
  'account',
  'pages',
  'products',
  'features',
  'plan',
];

export function reviewFieldTab(field: string): ReviewTabId {
  if (field.startsWith('pageContent.')) return 'pages';
  if (field.startsWith('social.')) return 'contact';
  if (field.startsWith('featureConsent')) return 'features';
  if (field === 'email' || field === 'password') return 'account';
  if (
    field === 'addressLine' ||
    field === 'contactEmail' ||
    field === 'contactPhone'
  ) {
    return 'contact';
  }
  if (field === 'companyName' || field === 'whatYouSell' || field.startsWith('target')) {
    return 'business';
  }
  return 'business';
}

export function proposalsForTab(
  tab: ReviewTabId,
  proposals: AnswerFixProposal[]
): AnswerFixProposal[] {
  return proposals.filter((p) => reviewFieldTab(p.field) === tab);
}

export function reviewTabHasIssues(state: OnboardingState, tab: ReviewTabId): boolean {
  return reviewTabIssueCount(state, tab) > 0;
}

export function reviewTabIssueMap(
  state: OnboardingState,
  proposals: AnswerFixProposal[] = []
): Record<ReviewTabId, boolean> {
  const map = Object.fromEntries(REVIEW_TAB_ORDER.map((t) => [t, false])) as Record<
    ReviewTabId,
    boolean
  >;
  for (const tab of REVIEW_TAB_ORDER) {
    if (reviewTabIssueCount(state, tab) > 0) map[tab] = true;
  }
  for (const p of proposals) {
    const tab = reviewFieldTab(p.field);
    map[tab] = true;
  }
  return map;
}

function reviewTabIssueCount(state: OnboardingState, tab: ReviewTabId): number {
  let n = 0;
  if (tab === 'business') {
    if (!state.companyName?.trim()) n++;
    if (!state.whatYouSell?.trim() && state.siteMode !== 'news') n++;
  }
  if (tab === 'brand') {
    if (!state.brandColor?.trim()) n++;
    if (!state.layout) n++;
  }
  if (tab === 'contact') {
    if (!state.addressLine?.trim() && !state.addressParts?.onlineOnly) n++;
    const ce = state.contactEmail || state.email;
    if (!ce?.trim() || !parseEmailInput(ce).ok) n++;
    if (
      !state.contactPhoneSkipped &&
      state.contactPhone?.trim() &&
      !parseSaPhoneInput(state.contactPhone).ok
    ) {
      n++;
    }
  }
  if (tab === 'pages' && state.siteMode !== 'news') {
    for (const key of ['about', 'contact', 'shop'] as const) {
      const hero = state.pageContent?.[key];
      if (!hero?.heading?.trim() || !hero?.intro?.trim()) n++;
    }
  }
  if (tab === 'products' && state.siteMode !== 'news') {
    if (!state.productsSkipped && (state.products?.length ?? 0) === 0) n++;
  }
  if (tab === 'features') {
    const offered = featuresOfferedInOnboarding(state);
    const consent = state.featureConsent || {};
    for (const id of offered) {
      if (consent[id] === undefined) n++;
    }
  }
  if (tab === 'account') {
    if (!state.email?.trim() || !parseEmailInput(state.email).ok) n++;
    if (!state.password || state.password.length < 8) n++;
  }
  return n;
}

export function proposalsForField(
  proposals: AnswerFixProposal[],
  field: string
): AnswerFixProposal[] {
  return proposals.filter((p) => p.field === field);
}