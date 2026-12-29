import { uiString } from '@/lib/i18n/onboarding-ui';
import type { OnboardingPhase, OnboardingState } from './types';
import { isNewsSite } from './onboarding-news';
import {
  isBusinessContextComplete,
  CONTEXT_FIELD_ORDER,
  contextFieldFilled,
} from './onboarding-context';
import { isPageContentComplete, PAGE_CONTENT_ORDER } from './onboarding-page-content';
import { onboardingProgressSectionLabel } from '@/lib/i18n/onboarding-progress-sections';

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
    phases: ['address', 'contact'],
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
      'payments_providers',
      'custom_domain_name',
      'answer_review',
      'open_chat',
      'review',
      'complete',
    ],
  },
];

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

const ACCOUNT_PHASES = new Set<OnboardingPhase>([
  'language',
  'choose_plan',
  'account_email',
  'social_confirm',
  'account_names',
  'account_password',
]);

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

function accountStepsTotal(state: OnboardingState): number {
  return (
    3 +
    (usesSocialAccountPath(state) ? 1 : 0) +
    accountNameStepsTotal(state) +
    accountPasswordStepsTotal(state)
  );
}

function accountStepPosition(state: OnboardingState): number {
  const phase = state.phase;
  if (!ACCOUNT_PHASES.has(phase)) {
    return accountStepsTotal(state);
  }
  if (phase === 'language') return 1;
  if (phase === 'choose_plan') return 2;
  if (phase === 'account_email') return 3;

  const social = usesSocialAccountPath(state);
  let at = 3;
  if (social) {
    if (phase === 'social_confirm') return at + 1;
    at += 1;
    const names = accountNameStepsTotal(state);
    if (phase === 'account_names') {
      if (names === 0) return at + 1;
      if (!state.firstName?.trim()) return at + 1;
      return at + 2;
    }
    return at + names;
  }

  const names = accountNameStepsTotal(state);
  if (phase === 'account_names') {
    if (names === 0) return at + 1;
    if (!state.firstName?.trim()) return at + 1;
    return at + 2;
  }
  if (phase === 'account_password') return at + names + 1;
  return 1;
}

function stepsInSection(state: OnboardingState, section: OnboardingProgressSection): number {
  if (section.id === 'account') return accountStepsTotal(state);
  if (section.id === 'business' && section.phases.includes('business_context')) {
    const newsExtra =
      (isNewsSite(state) ? 3 : 0) +
      2; /* company_name + what_you_sell */
    return newsExtra + CONTEXT_FIELD_ORDER.length;
  }
  if (section.id === 'pages') return PAGE_CONTENT_ORDER.length;
  if (section.id === 'review') return section.phases.length;
  return section.phases.length;
}

function stepInSection(state: OnboardingState, section: OnboardingProgressSection): number {
  const phase = state.phase;
  if (section.id === 'account') {
    return Math.min(accountStepPosition(state), accountStepsTotal(state));
  }
  if (section.id === 'business') {
    if (phase === 'company_name') return 1;
    if (phase === 'what_you_sell') return 2;
    if (phase === 'business_context') {
      const answered = CONTEXT_FIELD_ORDER.filter((f) => contextFieldFilled(state, f)).length;
      const lastContextStep = 2 + CONTEXT_FIELD_ORDER.length;
      return Math.min(3 + answered, lastContextStep);
    }
    if (phase === 'news_coverage') return 3 + CONTEXT_FIELD_ORDER.length;
    if (phase === 'news_sections') return 4 + CONTEXT_FIELD_ORDER.length;
    if (phase === 'news_editors') return 5 + CONTEXT_FIELD_ORDER.length;
    if (['address', 'contact', 'brand_colors', 'logo', 'layout', 'page_content', 'products', 'feature_consent', 'review', 'complete'].includes(phase)) {
      return stepsInSection(state, section);
    }
  }
  if (section.id === 'pages' && phase === 'page_content') {
    const key = state.pageContentCollect || PAGE_CONTENT_ORDER[0];
    return PAGE_CONTENT_ORDER.indexOf(key) + 1;
  }
  const idx = section.phases.indexOf(phase);
  if (idx >= 0) return idx + 1;
  if (phase === 'review' || phase === 'complete') return stepsInSection(state, section);
  return 1;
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
  const phase = state.phase;
  let sectionIndex = 1;
  let sectionLabel = sections[0]?.label ?? 'Setup';
  let active = sections[0];

  for (let i = 0; i < sections.length; i += 1) {
    const section = sections[i];
    const contains =
      section.phases.includes(phase) ||
      (section.id === 'business' && phase === 'business_context') ||
      (section.id === 'pages' && phase === 'page_content') ||
      (section.id === 'review' && (phase === 'review' || phase === 'complete'));
    if (contains) {
      active = section;
      sectionIndex = i + 1;
      sectionLabel = onboardingProgressSectionLabel(section.id, language);
      if (phase === 'business_context' && !isBusinessContextComplete(state)) {
        const story: Record<string, string> = {
          en: 'Business story',
          af: 'Besigheidsverhaal',
          zu: 'Indaba yebhizinisi',
          xh: 'Ibali leshishini',
        };
        const lang = language === 'af' || language === 'zu' || language === 'xh' ? language : 'en';
        sectionLabel = story[lang] ?? story.en;
      }
      if (phase === 'page_content' && !isPageContentComplete(state)) {
        const pages: Record<string, string> = {
          en: 'Page copy',
          af: 'Bladsyteks',
          zu: 'Umbhalo wekhasi',
          xh: 'Umbhalo wephepha',
        };
        const lang = language === 'af' || language === 'zu' || language === 'xh' ? language : 'en';
        sectionLabel = pages[lang] ?? pages.en;
      }
      break;
    }
  }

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
  const sections = sectionsForState(state);
  const phaseProgress = onboardingProgressForPhase(state, language);
  const activeIndex = Math.max(0, phaseProgress.sectionIndex - 1);
  const active = sections[activeIndex] ?? sections[0];

  let totalSteps = 0;
  let completedBefore = 0;
  for (let i = 0; i < sections.length; i += 1) {
    const steps = stepsInSection(state, sections[i]);
    totalSteps += steps;
    if (i < activeIndex) completedBefore += steps;
  }

  const currentStep = stepInSection(state, active);
  const weighted = completedBefore + currentStep;
  const percent = Math.min(
    100,
    Math.max(0, Math.round((weighted / Math.max(totalSteps, 1)) * 100))
  );

  const lang = language ?? state.chatLanguage ?? 'en';
  const description = phaseProgress.sectionLabel;
  const ariaLabel = uiString(lang, 'onboardingOverallProgressAria')
    .replace('{description}', description)
    .replace('{percent}', String(percent));

  return { percent, description, ariaLabel };
}