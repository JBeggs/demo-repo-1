import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  brandImageGenerationChargesUsage,
  brandImageGenerationPricingNote,
  isBrandImageFreeUsageKey,
  markBrandImageGenerationCompleted,
} from './brand-image-generation-billing';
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
});