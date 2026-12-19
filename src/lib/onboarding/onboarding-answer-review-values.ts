import type { PageHeroContent } from './types';
import type { AnswerFixProposal } from './onboarding-answer-review-types';

function tryParsePageHero(value: string): PageHeroContent | null {
  try {
    const parsed = JSON.parse(value) as PageHeroContent;
    if (parsed && typeof parsed === 'object') return parsed;
  } catch {
    /* not JSON */
  }
  return null;
}

/** Coerce API proposal values to strings (AI may return nested objects). */
export function coerceAnswerReviewProposalValue(value: unknown, field: string): string {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (field.startsWith('pageContent.') && typeof value === 'object') {
    return JSON.stringify(value);
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  return String(value);
}

/** Human-readable text for review UI (never `[object Object]`). */
export function formatAnswerReviewProposalValue(value: string, field: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (field.startsWith('pageContent.')) {
    const hero = tryParsePageHero(trimmed);
    if (hero) {
      return [hero.heading, hero.intro].filter(Boolean).join('\n\n');
    }
  }
  return trimmed;
}

export function pageHeroFromAnswerFixValue(
  field: string,
  value: string,
  existing?: PageHeroContent
): PageHeroContent | null {
  if (!field.startsWith('pageContent.')) return null;
  const hero = tryParsePageHero(value);
  if (hero) return hero;
  const text = value.trim();
  if (!text) return null;
  return {
    title: existing?.title || 'Page',
    heading: existing?.heading || text.slice(0, 120),
    intro: text,
  };
}

/** Only a proposal with a real, different suggestion can be accepted; the rest are notes. */
export function isAcceptableAnswerFix(p: Pick<AnswerFixProposal, 'suggestedValue' | 'currentValue' | 'field'>): boolean {
  if (p.field === 'featureConsent') return false;
  const suggested = p.suggestedValue.trim();
  return suggested !== '' && suggested !== p.currentValue.trim();
}
