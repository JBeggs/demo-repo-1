import type { OnboardingState } from './types';
import type { AnswerFixProposal } from './onboarding-answer-review-types';
import { isAcceptableAnswerFix, pageHeroFromAnswerFixValue } from './onboarding-answer-review-values';
import { propagateAnswerFix } from './answer-fix-propagate';
import { isAnswerTextField } from './answer-review-fields';
import { logAnswerReviewAcceptDiagnostics } from './onboarding-launch-diagnostics';

function setByPath(state: OnboardingState, field: string, value: string): OnboardingState {
  const next = {
    ...state,
    products: [...(state.products || [])],
    social: { ...(state.social || {}) },
  };
  if (isAnswerTextField(field)) next[field] = value;
  else if (field === 'email') next.email = value;
  else if (field === 'contactEmail') next.contactEmail = value;
  else if (field === 'contactPhone') next.contactPhone = value;
  else if (field.startsWith('social.')) {
    const key = field.split('.')[1] as keyof NonNullable<OnboardingState['social']>;
    if (value) next.social = { ...next.social, [key]: value };
    else if (next.social) delete next.social[key];
  } else if (field.startsWith('pageContent.')) {
    const pageKey = field.split('.')[1] as 'about' | 'contact' | 'shop';
    const existing = next.pageContent?.[pageKey];
    const parsed = pageHeroFromAnswerFixValue(field, value, existing);
    if (parsed) {
      next.pageContent = { ...next.pageContent, [pageKey]: parsed };
      // The published About body (content/about.md) comes from aboutContent — keep it in step,
      // same as editing the About intro in the review panel.
      if (pageKey === 'about' && parsed.intro?.trim()) next.aboutContent = parsed.intro;
      return next;
    }
    return state;
  } else if (field === 'featureConsent.newsletter_signup') {
    next.featureConsent = { ...next.featureConsent, newsletter_signup: false };
  }
  return next;
}

function applyFix(state: OnboardingState, p: AnswerFixProposal): OnboardingState {
  const changed = setByPath(state, p.field, p.suggestedValue);
  if (changed === state) return state;
  // Carry the same correction into every other place this text was copied to.
  return propagateAnswerFix(changed, p.currentValue, p.suggestedValue);
}

export function applySingleAnswerFix(
  state: OnboardingState,
  proposal: AnswerFixProposal
): OnboardingState {
  if (!isAcceptableAnswerFix(proposal)) {
    logAnswerReviewAcceptDiagnostics({
      step: 'answer_review_accept',
      proposalId: proposal.id,
      field: proposal.field,
      applied: false,
      reason: 'empty_suggested_value',
    });
    return state;
  }
  const next = applyFix(state, proposal);
  const applied = next !== state;
  logAnswerReviewAcceptDiagnostics({
    step: 'answer_review_accept',
    proposalId: proposal.id,
    field: proposal.field,
    applied,
    reason: applied ? undefined : 'set_by_path_no_change',
  });
  return next;
}

export function applyAcceptedAnswerFixes(
  state: OnboardingState,
  proposals: AnswerFixProposal[],
  decisions: Record<string, 'accepted' | 'rejected'>
): OnboardingState {
  let next = state;
  for (const p of proposals) {
    if (decisions[p.id] !== 'accepted') continue;
    if (!isAcceptableAnswerFix(p)) continue;
    next = applyFix(next, p);
  }
  return next;
}
