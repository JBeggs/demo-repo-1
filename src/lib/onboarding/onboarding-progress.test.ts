import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applyContextInput,
  CONTEXT_FIELD_ORDER,
  CONTEXT_SKIP,
} from './onboarding-context';
import { NEWS_MAGAZINE_BUSINESS_TYPE } from './onboarding-options';
import {
  onboardingOverallProgress,
  onboardingProgressForPhase,
} from './onboarding-progress';
import { emptyOnboardingState } from './types';

describe('onboardingOverallProgress', () => {
  it('starts near the beginning of the journey on language', () => {
    const state = { ...emptyOnboardingState(), phase: 'language' as const };
    const progress = onboardingOverallProgress(state, 'en');
    assert.ok(progress.percent >= 0 && progress.percent <= 12);
    assert.match(progress.description, /account/i);
    assert.match(progress.ariaLabel, /percent complete/i);
  });

  it('localizes the brief description', () => {
    const state = {
      ...emptyOnboardingState(),
      phase: 'brand_colors' as const,
      chatLanguage: 'af',
      companyName: 'Ko',
      whatYouSell: 'Brood',
      email: 'a@b.co',
      password: 'secret-password-1',
    };
    const progress = onboardingOverallProgress(state, 'af');
    assert.equal(progress.description, 'Handelsmerk');
    assert.match(progress.ariaLabel, /persent voltooi/);
  });

  it('news sites reach higher overall percent at the same phase', () => {
    const shared = {
      ...emptyOnboardingState(),
      phase: 'layout' as const,
      companyName: 'Daily',
      whatYouSell: NEWS_MAGAZINE_BUSINESS_TYPE,
      siteMode: 'news' as const,
      email: 'n@d.co',
      password: 'secret-password-1',
      brandColor: '#111111',
      brandColorsConfirmed: true,
    };
    const newsPct = onboardingOverallProgress(shared, 'en').percent;
    const shopPct = onboardingOverallProgress(
      { ...shared, siteMode: undefined, whatYouSell: 'Retail shop' },
      'en'
    ).percent;
    assert.ok(newsPct > shopPct);
  });

  it('social signup stays in a sensible band versus email password step', () => {
    const emailPath = {
      ...emptyOnboardingState(),
      phase: 'account_password' as const,
      chatLanguage: 'en',
      email: 'u@x.co',
      firstName: 'A',
      lastName: 'B',
    };
    const socialPath = {
      ...emptyOnboardingState(),
      phase: 'social_confirm' as const,
      chatLanguage: 'en',
      authMode: 'social' as const,
      socialProfilePending: true,
      email: 'u@x.co',
      firstName: 'Ada',
      lastName: 'Lovelace',
    };
    const emailPct = onboardingOverallProgress(emailPath, 'en').percent;
    const socialPct = onboardingOverallProgress(socialPath, 'en').percent;
    assert.ok(emailPct > 0);
    assert.ok(socialPct > 0);
    assert.ok(socialPct <= emailPct + 8);
  });

  it('advances monotonically through business context answers', () => {
    let state = {
      ...emptyOnboardingState(),
      phase: 'business_context' as const,
      contextCollectField: 'target_customers' as const,
      companyName: 'Lantern',
      whatYouSell: 'Ceramics',
      chatLanguage: 'en',
      email: 'a@b.co',
      password: 'secret-password-1',
    };
    const percents: number[] = [onboardingOverallProgress(state, 'en').percent];
    for (const field of CONTEXT_FIELD_ORDER) {
      const answer =
        field === 'social' || field === 'hours' || field === 'cta' ? CONTEXT_SKIP : `answer-${field}`;
      state = applyContextInput(state, field, answer);
      percents.push(onboardingOverallProgress(state, 'en').percent);
    }
    for (let i = 1; i < percents.length; i += 1) {
      assert.ok(
        percents[i] >= percents[i - 1],
        `percent fell from ${percents[i - 1]} to ${percents[i]} at answer ${i}`
      );
    }
  });

  it('review section advances with sub-phase', () => {
    const extras = {
      ...emptyOnboardingState(),
      phase: 'optional_extras' as const,
      companyName: 'X',
      whatYouSell: 'Y',
      email: 'a@b.co',
      password: 'secret-password-1',
    };
    const review = { ...extras, phase: 'review' as const };
    const extrasProgress = onboardingOverallProgress(extras, 'en');
    const reviewProgress = onboardingOverallProgress(review, 'en');
    assert.ok(reviewProgress.percent >= extrasProgress.percent);
    assert.equal(onboardingProgressForPhase(review, 'en').stepInSection, 7);
  });
});