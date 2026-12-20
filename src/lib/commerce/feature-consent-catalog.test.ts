import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AI_PLANS } from '@/config/ai-allowances';
import { PLAN_FEATURES } from '@/config/plan-features';
import {
  FEATURE_CONSENT_CATALOG,
  FEATURE_CONSENT_IDS,
} from './feature-consent-catalog';
import { featureConsentPlanSectionHeading } from './feature-consent-plan-display';

describe('feature consent catalog', () => {
  it('defines description and onboarding note for every feature', () => {
    for (const id of FEATURE_CONSENT_IDS) {
      const row = FEATURE_CONSENT_CATALOG.find((f) => f.id === id);
      assert.ok(row, id);
      assert.ok(row.description.trim().length > 10, id);
      assert.ok(row.onboardingPlanNote.trim().length > 0, id);
    }
  });
});

describe('feature consent plan section headings', () => {
  it('uses PLAN_FEATURES and AI_PLANS prices for panel sections', () => {
    const free = featureConsentPlanSectionHeading('free', 'commerce');
    assert.equal(free.priceZarMonthly, PLAN_FEATURES.free.priceZarMonthly);
    assert.equal(free.priceZarMonthly, AI_PLANS.free.priceZar);
    assert.equal(free.priceFormatted, 'R0/month');
    assert.match(free.keyLimitSummary, /10 products/);

    const start = featureConsentPlanSectionHeading('start', 'commerce');
    assert.equal(start.priceZarMonthly, AI_PLANS.start.priceZar);
    assert.equal(start.priceFormatted, 'R99/month');
    assert.match(start.keyLimitSummary, /50 products/);

    const grow = featureConsentPlanSectionHeading('grow', 'commerce');
    assert.equal(grow.priceZarMonthly, AI_PLANS.grow.priceZar);
    assert.equal(grow.priceFormatted, 'R249/month');

    const news = featureConsentPlanSectionHeading('news', 'news');
    assert.equal(news.priceZarMonthly, AI_PLANS.news.priceZar);
    assert.equal(news.priceFormatted, 'R1 298/month');
    assert.match(news.keyLimitSummary, /News publisher/);
  });
});