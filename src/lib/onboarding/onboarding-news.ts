import { NEWS_MAGAZINE_BUSINESS_TYPE } from './onboarding-options';
import type { OnboardingState } from './types';
import {
  parseCommaList,
  slugifyNews,
  type NewsEditor,
  type NewsSection,
} from '@/lib/news/article-types';

export function isNewsSite(state: Pick<OnboardingState, 'siteMode' | 'whatYouSell'>): boolean {
  if (state.siteMode === 'news') return true;
  const w = (state.whatYouSell || '').toLowerCase();
  return w.includes('news') && w.includes('magazine');
}

export function applyNewsBusinessSelection(state: OnboardingState): OnboardingState {
  if ((state.whatYouSell || '').toLowerCase().startsWith('news')) {
    return { ...state, siteMode: 'news', whatYouSell: NEWS_MAGAZINE_BUSINESS_TYPE };
  }
  return state;
}

export function newsSectionsFromState(state: OnboardingState): NewsSection[] {
  const names = parseCommaList(state.newsSectionsRaw);
  const palette = ['#DC2626', '#2563EB', '#059669', '#7C3AED', '#D97706'];
  return names.map((name, i) => ({
    name,
    slug: slugifyNews(name),
    color: palette[i % palette.length],
  }));
}

export function newsEditorsFromState(state: OnboardingState): NewsEditor[] {
  const names = parseCommaList(state.newsEditorsRaw);
  return names.map((name) => ({ name, slug: slugifyNews(name) }));
}

export function buildNewsSettingsFromState(state: OnboardingState) {
  if (!isNewsSite(state)) return undefined;
  const coverage = state.newsCoverageAreas?.trim();
  return {
    coverageAreas: coverage || undefined,
    sections: newsSectionsFromState(state),
    editors: newsEditorsFromState(state),
    breakingHeadline: state.newsBreakingHeadline,
  };
}