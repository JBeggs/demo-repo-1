import type { OnboardingPhase, OnboardingState } from './types';
import { isNewsSite } from './onboarding-news';
import {
  isBusinessContextComplete,
  CONTEXT_FIELD_ORDER,
  contextFieldFilled,
  type ContextCollectField,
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
    phases: ['language', 'choose_plan', 'account_email', 'account_names', 'account_password'],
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

function stepsInSection(state: OnboardingState, section: OnboardingProgressSection): number {
  if (section.id === 'business' && section.phases.includes('business_context')) {
    const newsExtra =
      (isNewsSite(state) ? 3 : 0) +
      2; /* company_name + what_you_sell */
    return newsExtra + CONTEXT_FIELD_ORDER.length;
  }
  if (section.id === 'pages') return PAGE_CONTENT_ORDER.length;
  if (section.id === 'review') return 1;
  return section.phases.length;
}

function stepInSection(state: OnboardingState, section: OnboardingProgressSection): number {
  const phase = state.phase;
  if (section.id === 'business') {
    if (phase === 'company_name') return 1;
    if (phase === 'what_you_sell') return 2;
    if (phase === 'business_context') {
      const order = CONTEXT_FIELD_ORDER;
      let idx = 0;
      const current = state.contextCollectField as ContextCollectField | undefined;
      if (current && order.includes(current)) {
        idx = order.indexOf(current);
      } else {
        const nextIdx = order.findIndex((f) => !contextFieldFilled(state, f));
        idx = nextIdx >= 0 ? nextIdx : order.length - 1;
      }
      return 3 + idx;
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