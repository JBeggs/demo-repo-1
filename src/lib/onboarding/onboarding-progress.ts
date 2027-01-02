import { uiString } from '@/lib/i18n/onboarding-ui';
import {
  onboardingProgressPhaseLabel,
  onboardingProgressSectionLabel,
} from '@/lib/i18n/onboarding-progress-sections';
import type { FeatureConsentId } from '@/lib/commerce/feature-consent';
import type { OnboardingPhase, OnboardingState } from './types';
import { isNewsSite } from './onboarding-news';
import {
  isBusinessContextComplete,
  CONTEXT_FIELD_ORDER,
  contextFieldFilled,
} from './onboarding-context';
import { isPageContentComplete, PAGE_CONTENT_ORDER } from './onboarding-page-content';
import { ONBOARDING_PHASE_ORDER } from './phase-resume';
import { selectedOptionalExtraIds } from './optional-extras';

export type ProgressSectionId =
  | 'account'
  | 'business'
  | 'location'
  | 'brand'
  | 'layout'
  | 'pages'
  | 'catalog'
  | 'review';

export type OnboardingProgressSection = {
  id: ProgressSectionId;
  label: string;
  phases: OnboardingPhase[];
};

const BASE_SECTIONS: OnboardingProgressSection[] = [
  {
    id: 'account',
    label: 'Account',
    phases: ['language', 'choose_plan', 'account_email', 'social_confirm', 'account_names', 'account_password'],
  },
  {
    id: 'business',
    label: 'Business',
    phases: ['company_name', 'what_you_sell', 'business_context', 'news_coverage', 'news_sections', 'news_editors'],
  },
  {
    id: 'location',
    label: 'Location & contact',
    phases: ['address', 'contact', 'social'],
  },
  {
    id: 'brand',
    label: 'Brand',
    phases: ['brand_colors', 'logo'],
  },
  {
    id: 'layout',
    label: 'Layout',
    phases: ['layout'],
  },
  {
    id: 'pages',
    label: 'Pages',
    phases: ['page_content'],
  },
  {
    id: 'catalog',
    label: 'Products',
    phases: ['products'],
  },
  {
    id: 'review',
    label: 'Review',
    phases: [
      'optional_extras',
      'feature_consent',
      'custom_domain_name',
      'calcom_booking_link',
      'payments_providers',
      'open_chat',
      'answer_review',
      'review',
      'complete',
    ],
  },
];

const ACCOUNT_PHASES = new Set<OnboardingPhase>([
  'language',
  'choose_plan',
  'account_email',
  'social_confirm',
  'account_names',
  'account_password',
]);

const REVIEW_PHASES = new Set<OnboardingPhase>([
  'optional_extras',
  'feature_consent',
  'custom_domain_name',
  'payments_providers',
  'calcom_booking_link',
  'answer_review',
  'open_chat',
  'review',
  'complete',
]);

function sectionsForState(state: OnboardingState): OnboardingProgressSection[] {
  const news = isNewsSite(state);
  return BASE_SECTIONS.filter((s) => !(news && s.id === 'catalog')).map((s) => {
    if (s.id !== 'business' || news) return s;
    return {
      ...s,
      phases: s.phases.filter((p) => !p.startsWith('news_')),
    };
  });
}

function usesSocialAccountPath(state: OnboardingState): boolean {
  return (
    state.authMode === 'social' ||
    Boolean(state.socialAuthConfirmed) ||
    Boolean(state.socialProfilePending) ||
    state.phase === 'social_confirm'
  );
}

function accountNameStepsTotal(state: OnboardingState): number {
  if (state.ownerEmailUseExistingAccount && state.authMode !== 'social') {
    return 0;
  }
  if (usesSocialAccountPath(state)) {
    let steps = 0;
    if (!state.firstName?.trim()) steps += 1;
    if (!state.lastName?.trim()) steps += 1;
    return steps;
  }
  return 2;
}

function accountPasswordStepsTotal(state: OnboardingState): number {
  return usesSocialAccountPath(state) ? 0 : 1;
}

export function sectionIdForOnboardingPhase(phase: OnboardingPhase): ProgressSectionId {
  if (ACCOUNT_PHASES.has(phase)) return 'account';
  if (
    phase === 'company_name' ||
    phase === 'what_you_sell' ||
    phase === 'business_context' ||
    phase === 'news_coverage' ||
    phase === 'news_sections' ||
    phase === 'news_editors'
  ) {
    return 'business';
  }
  if (phase === 'address' || phase === 'contact' || phase === 'social') return 'location';
  if (phase === 'brand_colors' || phase === 'logo') return 'brand';
  if (phase === 'layout') return 'layout';
  if (phase === 'page_content') return 'pages';
  if (phase === 'products') return 'catalog';
  if (REVIEW_PHASES.has(phase)) return 'review';
  return 'review';
}

function reviewCollectorPhases(state: OnboardingState): OnboardingPhase[] {
  const phases: OnboardingPhase[] = [];
  const consent = state.featureConsent ?? {};
  const selected = new Set(selectedOptionalExtraIds(state));
  const includeCollector = (id: FeatureConsentId, phase: OnboardingPhase) =>
    consent[id] === true || selected.has(id) || state.phase === phase;

  if (includeCollector('custom_domain', 'custom_domain_name')) {
    phases.push('custom_domain_name');
  }
  if (includeCollector('calcom_bookings', 'calcom_booking_link')) {
    phases.push('calcom_booking_link');
  }
  if (includeCollector('online_card_checkout', 'payments_providers')) {
    phases.push('payments_providers');
  }
  return phases;
}

function shouldCountPipelinePhase(state: OnboardingState, phase: OnboardingPhase): boolean {
  switch (phase) {
    case 'social_confirm':
      return usesSocialAccountPath(state);
    case 'account_names':
      return accountNameStepsTotal(state) > 0;
    case 'account_password':
      return accountPasswordStepsTotal(state) > 0;
    case 'news_coverage':
    case 'news_sections':
    case 'news_editors':
      return isNewsSite(state);
    case 'products':
      return !isNewsSite(state);
    case 'feature_consent':
    case 'payments_providers':
    case 'custom_domain_name':
    case 'calcom_booking_link':
      return false;
    default:
      return true;
  }
}

export function buildOnboardingProgressMilestones(state: OnboardingState): OnboardingPhase[] {
  const milestones: OnboardingPhase[] = [];
  for (const phase of ONBOARDING_PHASE_ORDER) {
    if (!shouldCountPipelinePhase(state, phase)) continue;
    if (phase === 'optional_extras') {
      milestones.push('optional_extras');
      for (const collector of reviewCollectorPhases(state)) {
        milestones.push(collector);
      }
      continue;
    }
    if (phase === 'business_context') {
      for (let i = 0; i < CONTEXT_FIELD_ORDER.length; i += 1) {
        milestones.push('business_context');
      }
      continue;
    }
    if (phase === 'page_content') {
      for (let i = 0; i < PAGE_CONTENT_ORDER.length; i += 1) {
        milestones.push('page_content');
      }
      continue;
    }
    if (phase === 'account_names') {
      for (let i = 0; i < accountNameStepsTotal(state); i += 1) {
        milestones.push('account_names');
      }
      continue;
    }
    milestones.push(phase);
  }
  return milestones;
}

export function onboardingProgressUnits(state: OnboardingState): { current: number; total: number } {
  const milestones = buildOnboardingProgressMilestones(state);
  const total = Math.max(milestones.length, 1);
  const phase = state.phase === 'feature_consent' ? 'optional_extras' : state.phase;
  const firstIdx = milestones.indexOf(phase);
  if (firstIdx < 0) {
    const fallbackIdx = ONBOARDING_PHASE_ORDER.indexOf(phase);
    const approx = fallbackIdx >= 0 ? Math.min(fallbackIdx + 1, total) : 1;
    return { current: approx, total };
  }

  if (phase === 'business_context') {
    const answered = CONTEXT_FIELD_ORDER.filter((f) => contextFieldFilled(state, f)).length;
    const onStep = Math.min(Math.max(answered + 1, 1), CONTEXT_FIELD_ORDER.length);
    return { current: firstIdx + onStep, total };
  }
  if (phase === 'page_content') {
    const key = state.pageContentCollect || PAGE_CONTENT_ORDER[0];
    const onStep = PAGE_CONTENT_ORDER.indexOf(key) + 1;
    return { current: firstIdx + onStep, total };
  }
  if (phase === 'account_names') {
    let onStep = 1;
    if (state.firstName?.trim()) onStep = 2;
    const cap = accountNameStepsTotal(state);
    if (cap === 0) onStep = 1;
    else onStep = Math.min(onStep, cap);
    return { current: firstIdx + onStep, total };
  }

  const lastIdx = milestones.lastIndexOf(phase);
  return { current: lastIdx + 1, total };
}

function stepsInSection(state: OnboardingState, section: OnboardingProgressSection): number {
  const milestones = buildOnboardingProgressMilestones(state);
  return milestones.filter((m) => sectionIdForOnboardingPhase(m) === section.id).length;
}

function stepInSection(state: OnboardingState, section: OnboardingProgressSection): number {
  const milestones = buildOnboardingProgressMilestones(state);
  const { current } = onboardingProgressUnits(state);
  let seen = 0;
  for (let i = 0; i < milestones.length; i += 1) {
    if (sectionIdForOnboardingPhase(milestones[i]) === section.id) {
      seen += 1;
    }
    if (i + 1 === current) {
      return seen;
    }
  }
  return milestones.filter((m) => sectionIdForOnboardingPhase(m) === section.id).length;
}

function progressDescription(state: OnboardingState, language?: string): string {
  const phase = state.phase;
  const phaseLabel = onboardingProgressPhaseLabel(phase, language);
  if (phaseLabel && REVIEW_PHASES.has(phase)) {
    return phaseLabel;
  }
  const sectionId = sectionIdForOnboardingPhase(phase);
  let label = onboardingProgressSectionLabel(sectionId, language);
  if (phase === 'business_context' && !isBusinessContextComplete(state)) {
    const story: Record<string, string> = {
      en: 'Business story',
      af: 'Besigheidsverhaal',
      zu: 'Indaba yebhizinisi',
      xh: 'Ibali leshishini',
    };
    const lang = language === 'af' || language === 'zu' || language === 'xh' ? language : 'en';
    label = story[lang] ?? story.en;
  }
  if (phase === 'page_content' && !isPageContentComplete(state)) {
    const pages: Record<string, string> = {
      en: 'Page copy',
      af: 'Bladsyteks',
      zu: 'Umbhalo wekhasi',
      xh: 'Umbhalo wephepha',
    };
    const lang = language === 'af' || language === 'zu' || language === 'xh' ? language : 'en';
    label = pages[lang] ?? pages.en;
  }
  return label;
}

export function onboardingProgressForPhase(
  state: OnboardingState,
  language?: string
): {
  sectionLabel: string;
  sectionIndex: number;
  sectionTotal: number;
  stepInSection: number;
  stepsInSection: number;
} {
  const sections = sectionsForState(state);
  const sectionId = sectionIdForOnboardingPhase(state.phase);
  const sectionIndex = Math.max(
    1,
    sections.findIndex((s) => s.id === sectionId) + 1
  );
  const active = sections[sectionIndex - 1] ?? sections[0];
  const sectionLabel = progressDescription(state, language);
  const stepsInSec = stepsInSection(state, active);
  const stepInSec = Math.min(stepInSection(state, active), stepsInSec);

  return {
    sectionLabel,
    sectionIndex,
    sectionTotal: sections.length,
    stepInSection: stepInSec,
    stepsInSection: stepsInSec,
  };
}

export function onboardingOverallProgress(
  state: OnboardingState,
  language?: string
): {
  percent: number;
  description: string;
  ariaLabel: string;
} {
  const { current, total } = onboardingProgressUnits(state);
  const percent = Math.min(100, Math.max(0, Math.round((current / total) * 100)));
  const description = progressDescription(state, language);
  const lang = language ?? state.chatLanguage ?? 'en';
  const ariaLabel = uiString(lang, 'onboardingOverallProgressAria')
    .replace('{description}', description)
    .replace('{percent}', String(percent));

  return { percent, description, ariaLabel };
}