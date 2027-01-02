import type { OnboardingPhase, OnboardingState } from './types';
import { isAddressComplete } from './onboarding-address';
import { isContactComplete } from './onboarding-contact';
import { isProductsPhaseComplete } from './onboarding-products';
import { isNewsSite } from './onboarding-news';
import { isBusinessContextComplete } from './onboarding-context';
import { isPageContentComplete } from './onboarding-page-content';
import { isFeatureConsentPhaseComplete } from '@/lib/commerce/feature-consent';

export const ONBOARDING_PHASE_ORDER: OnboardingPhase[] = [
  'language',
  'choose_plan',
  'account_email',
  'social_confirm',
  'account_names',
  'account_password',
  'company_name',
  'what_you_sell',
  'business_context',
  'news_coverage',
  'news_sections',
  'news_editors',
  'address',
  'contact',
  'social',
  'brand_colors',
  'logo',
  'layout',
  'page_content',
  'products',
  'feature_consent',
  'optional_extras',
  'custom_domain_name',
  'calcom_booking_link',
  'payments_providers',
  'open_chat',
  'answer_review',
  'review',
  'complete',
];

function phaseIndex(phase: OnboardingPhase): number {
  const i = ONBOARDING_PHASE_ORDER.indexOf(phase);
  return i < 0 ? 0 : i;
}

/** Only move the user back to an earlier pipeline step if they have not passed it yet. */
function atOrBeforePhase(current: OnboardingPhase, marker: OnboardingPhase): boolean {
  return phaseIndex(current) <= phaseIndex(marker);
}

/** Move phase forward for fields already collected so we never re-ask. */
export function resolvePhaseFromAnswers(state: OnboardingState): OnboardingState {
  const next = { ...state, products: [...(state.products || [])] };
  let phase: OnboardingPhase = next.phase;

  const jump = (p: OnboardingPhase) => {
    phase = p;
  };

  if (!next.chatLanguage) {
    jump('language');
    return { ...next, phase };
  }
  if (
    next.socialProfilePending &&
    !next.socialAuthConfirmed &&
    !next.socialProfileEditMode
  ) {
    jump('social_confirm');
    return { ...next, phase };
  }
  if (!next.billingPlanId) {
    jump('choose_plan');
    return { ...next, phase };
  }
  if (!next.email) {
    jump('account_email');
    return { ...next, phase };
  }
  if (next.socialProfileEditMode) {
    if (next.socialEditPhase === 'email') {
      jump('account_email');
    } else {
      jump('account_names');
    }
    return { ...next, phase };
  }
  if (!next.firstName?.trim() || !next.lastName?.trim()) {
    if (
      (!next.ownerEmailUseExistingAccount || next.authMode === 'social') &&
      atOrBeforePhase(phase, 'account_names')
    ) {
      jump('account_names');
      return { ...next, phase };
    }
  }
  if (!next.password) {
    if (next.authMode === 'social' && next.socialAuthConfirmed) {
      // passwordless social account
    } else if (atOrBeforePhase(phase, 'account_password')) {
      jump('account_password');
      return { ...next, phase };
    }
  }
  if (!next.companyName) {
    jump('company_name');
    return { ...next, phase };
  }
  if (!next.whatYouSell) {
    jump('what_you_sell');
    return { ...next, phase };
  }
  if (
    !isBusinessContextComplete(next) &&
    atOrBeforePhase(phase, 'business_context') &&
  !next.brandingStep &&
    phase !== 'logo'
  ) {
    jump('business_context');
    return { ...next, phase };
  }
  if (isNewsSite(next)) {
    if (!next.newsCoverageAreas && !next.newsCoverageSkipped) {
      jump('news_coverage');
      return { ...next, phase };
    }
    if (!next.newsSectionsRaw && !next.newsSectionsSkipped) {
      jump('news_sections');
      return { ...next, phase };
    }
    if (!next.newsEditorsRaw && !next.newsEditorsSkipped) {
      jump('news_editors');
      return { ...next, phase };
    }
  }
  if (!isAddressComplete(next) && atOrBeforePhase(phase, 'address')) {
    jump('address');
    return { ...next, phase };
  }
  if (!isContactComplete(next) && atOrBeforePhase(phase, 'contact')) {
    jump('contact');
    return { ...next, phase };
  }
  if (next.social === undefined && phase === 'social') {
    // social optional — only stay on social if we never left it empty-handed
  }
  if (
    (!next.brandColor || !next.brandColorsConfirmed) &&
    atOrBeforePhase(phase, 'brand_colors')
  ) {
    jump('brand_colors');
    return { ...next, phase };
  }
  if (phase === 'brand_colors' && next.brandColorsConfirmed) {
    return { ...next, phase: 'brand_colors' };
  }
  if (next.brandingStep || phase === 'logo') {
    jump('logo');
    return { ...next, phase };
  }
  if ((!next.layout || !next.layoutConfirmed) && atOrBeforePhase(phase, 'layout')) {
    jump('layout');
    return { ...next, phase };
  }
  if (phase === 'layout' && next.layoutConfirmed) {
    return { ...next, phase: 'layout' };
  }
  if (!isPageContentComplete(next) && atOrBeforePhase(phase, 'page_content')) {
    jump('page_content');
    return { ...next, phase };
  }
  if (
    !isNewsSite(next) &&
    !isProductsPhaseComplete(next) &&
    atOrBeforePhase(phase, 'products')
  ) {
    jump('products');
    return { ...next, phase };
  }
  if (next.phase === 'open_chat') {
    return { ...next, phase: 'open_chat' };
  }
  if (
    phase === 'custom_domain_name' ||
    phase === 'calcom_booking_link' ||
    phase === 'payments_providers'
  ) {
    return { ...next, phase };
  }
  if (!isFeatureConsentPhaseComplete(next)) {
    jump('optional_extras');
    return { ...next, phase };
  }
  if (
    !next.answerReview?.completed &&
    phase !== 'answer_review' &&
    phase !== 'open_chat' &&
    atOrBeforePhase(phase, 'open_chat')
  ) {
    jump('open_chat');
    return { ...next, phase };
  }
  if (
    phase !== 'complete' &&
    phase !== 'review' &&
    phase !== 'open_chat' &&
    atOrBeforePhase(phase, 'review')
  ) {
    jump('review');
  }
  return { ...next, phase };
}