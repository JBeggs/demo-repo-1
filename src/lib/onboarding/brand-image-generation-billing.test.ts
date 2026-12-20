import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  brandImageGenerationChargesUsage,
  brandImageGenerationDoneChargesUsage,
  brandImageGenerationPricingNote,
  brandImageJobChargesUsage,
  isBrandImageFreeUsageKey,
  markBrandImageGenerationCompleted,
} from './brand-image-generation-billing';
import { assistantMessageAfterImageGeneration } from './onboarding-image-generation';
import { emptyOnboardingState } from './types';

describe('brand-image-generation-billing', () => {
  it('first logo and banner runs are free', () => {
    const state = emptyOnboardingState();
    assert.equal(brandImageGenerationChargesUsage(state, 'logo'), false);
    assert.equal(brandImageGenerationChargesUsage(state, 'banner'), false);
  });

  it('regenerate and repeat runs charge', () => {
    const regenLogo = { ...emptyOnboardingState(), logoDescribeRegenerate: true };
    assert.equal(brandImageGenerationChargesUsage(regenLogo, 'logo'), true);
    const done = markBrandImageGenerationCompleted(emptyOnboardingState(), 'logo');
    assert.equal(brandImageGenerationChargesUsage(done, 'logo'), true);
  });

  it('free usage key is detected', () => {
    assert.equal(isBrandImageFreeUsageKey('free:logo'), true);
    assert.equal(isBrandImageFreeUsageKey('usage-1'), false);
  });

  it('pricing notes differ for free vs paid', () => {
    const free = brandImageGenerationPricingNote('en', false);
    const paid = brandImageGenerationPricingNote('en', true);
    assert.match(free, /first logo/i);
    assert.match(paid, /regeneration/i);
    const zuFree = brandImageGenerationPricingNote('zu', false);
    assert.doesNotMatch(zuFree, /monthly AI edits/i);
  });

  it('infers free job billing from usageKey when chargesUsage is omitted', () => {
    assert.equal(
      brandImageJobChargesUsage({ usageKey: 'free:banner' }),
      false
    );
    assert.equal(
      brandImageGenerationDoneChargesUsage({
        job: { usageKey: 'free:banner' },
      }),
      false
    );
    const msg = assistantMessageAfterImageGeneration('banner', {
      ok: true,
      status: 'done',
      imageUrls: ['data:image/webp;base64,AA'],
      pricingNote: brandImageGenerationPricingNote('en', false),
    });
    assert.doesNotMatch(msg, /regeneration uses one of your monthly AI edits/i);
    assert.match(msg, /first logo/i);
  });

  it('first banner stays free after logo completed', () => {
    let state = markBrandImageGenerationCompleted(emptyOnboardingState(), 'logo');
    assert.equal(brandImageGenerationChargesUsage(state, 'banner'), false);
  });
});