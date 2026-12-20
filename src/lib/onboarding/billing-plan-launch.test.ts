import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import { billingPlanIdForLaunch } from './billing-plan-launch';
import { NEWS_MAGAZINE_BUSINESS_TYPE } from './onboarding-news';

describe('billingPlanIdForLaunch', () => {
  it('uses news tier for news sites', () => {
    const id = billingPlanIdForLaunch({
      ...emptyOnboardingState(),
      whatYouSell: NEWS_MAGAZINE_BUSINESS_TYPE,
      siteMode: 'news',
    });
    assert.equal(id, 'news');
  });

  it('uses highest selected plan from paid extras', () => {
    const id = billingPlanIdForLaunch({
      ...emptyOnboardingState(),
      paidExtrasSelections: [
        { featureId: 'plan_start', label: 'Start', planId: 'start' },
        { featureId: 'plan_grow', label: 'Grow', planId: 'grow' },
      ],
    });
    assert.equal(id, 'grow');
  });
});