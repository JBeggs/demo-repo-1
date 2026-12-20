import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AI_PLANS, AI_CREDIT_PACKS } from '@/config/ai-allowances';
import {
  FEATURES_NOT_PRICED_IN_REPO,
  ONBOARDING_PRICING_CATALOG,
  catalogEntry,
} from '@/config/onboarding-pricing-catalog';
import {
  appendPricingIntroOnce,
  pricingWelcomeBlurb,
  recordPaidExtra,
  reviewFeatureToPricingId,
} from './onboarding-pricing';
import { emptyOnboardingState } from './types';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { localGetCompanyAiUsage, localConsumeOneAiEdit } from '@/lib/server/ai-usage-local';
import { generateOnboardingBrandImages } from '@/lib/server/ai-image-client';

describe('onboarding pricing awareness', () => {
  it('welcome blurb cites only configured plan prices', () => {
    const blurb = pricingWelcomeBlurb();
    assert.ok(blurb.includes(`R${AI_PLANS.start.priceZar}`));
    assert.ok(blurb.includes(`R${AI_PLANS.grow.priceZar}`));
    assert.ok(blurb.includes(`R${AI_PLANS.business.priceZar}`));
    assert.ok(!blurb.includes('R129'));
  });

  it('selectable plans appear after language pick (email step is separate)', () => {
    const messages = [
      { id: '1', role: 'user' as const, content: 'English', createdAt: 1 },
    ];
    const turn = runScriptedOnboardingTurn(messages, emptyOnboardingState());
    assert.equal(turn.state.phase, 'choose_plan');
    assert.equal(turn.pricingPlansSelectable, true);
    assert.equal(turn.embedPricingPlans, true);
  });

  it('maps checkout and domain to Start R99 and bookings to Grow R249', () => {
    assert.equal(reviewFeatureToPricingId('Cart, checkout & payments'), 'online_payments');
    assert.equal(reviewFeatureToPricingId('Custom domain'), 'custom_domain');
    assert.equal(reviewFeatureToPricingId('Newsletter sign-up'), null);
    assert.equal(reviewFeatureToPricingId('Cal.com bookings'), 'newsletter_booking');
    const pay = catalogEntry('online_payments');
    assert.equal(pay.priceZarMonthly, AI_PLANS.start.priceZar);
    assert.equal(pay.planId, 'start');
    assert.ok(!FEATURES_NOT_PRICED_IN_REPO.includes('online_payments'));
    const { mention } = recordPaidExtra(emptyOnboardingState(), 'online_payments');
    assert.ok(mention?.includes(`R${AI_PLANS.start.priceZar}`));
    const news = catalogEntry('newsletter_booking');
    assert.equal(news.priceZarMonthly, AI_PLANS.grow.priceZar);
    const { mention: growMention } = recordPaidExtra(emptyOnboardingState(), 'newsletter_booking');
    assert.ok(growMention?.includes(`R${AI_PLANS.grow.priceZar}`));
    assert.ok(growMention?.includes('every plan'));
    assert.ok(growMention?.includes('optional') || growMention?.includes('Optional'));
    assert.ok(growMention?.includes('by default'));
  });

  it('catalog AI prices match ai-allowances.ts', () => {
    assert.equal(catalogEntry('plan_start').priceZarMonthly, AI_PLANS.start.priceZar);
    assert.equal(catalogEntry('plan_grow').priceZarMonthly, AI_PLANS.grow.priceZar);
    assert.equal(catalogEntry('plan_news').priceZarMonthly, 1298);
    assert.ok(
      catalogEntry('credit_pack').gentleMention.includes(`R${AI_CREDIT_PACKS[0].priceZar}`)
    );
  });
});

describe('onboarding brand image generation', () => {
  it('mock API returns placeholder images without external URLs', async () => {
    process.env.NEXT_PUBLIC_MOCK_API = 'true';
    const images = await generateOnboardingBrandImages({
      kind: 'logo',
      businessName: 'Lantern Co',
      whatYouSell: 'Ceramics',
      brandColor: '#4F46E5',
    });
    assert.equal(images.length, 3);
    assert.ok(images.every((u) => u.startsWith('data:image')));
    delete process.env.NEXT_PUBLIC_MOCK_API;
  });

  it('local AI usage decreases when reserve consumes an edit', async () => {
    const companyId = `test-pricing-${Date.now()}`;
    await localConsumeOneAiEdit(companyId);
    const before = await localGetCompanyAiUsage(companyId);
    await localConsumeOneAiEdit(companyId);
    const after = await localGetCompanyAiUsage(companyId);
    assert.ok(after.monthlyUsed > before.monthlyUsed);
  });
});