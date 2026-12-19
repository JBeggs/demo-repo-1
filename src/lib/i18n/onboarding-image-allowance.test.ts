import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AI_PLANS } from '@/config/ai-allowances';
import { onboardingImageAllowanceExceededMessage } from './onboarding-image-allowance';

describe('onboarding image allowance copy', () => {
  it('mentions Start plan and credit packs for each language', () => {
    for (const lang of ['en', 'af', 'zu', 'xh'] as const) {
      const msg = onboardingImageAllowanceExceededMessage(lang);
      assert.ok(msg.includes(String(AI_PLANS.start.priceZar)));
      assert.match(msg, /credit|krediet|ekredithi/i);
      assert.match(msg, /upload|laai|layisha/i);
    }
  });
});