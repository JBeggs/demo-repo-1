import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import { onboardingProductLimitMessage } from './onboarding-products';
import { PLAN_FEATURES } from '@/config/plan-features';

describe('onboarding product limits', () => {
  it('warns when free cap reached during wizard', () => {
    const state = emptyOnboardingState();
    const cap = PLAN_FEATURES.free.maxProducts;
    for (let i = 0; i < cap; i += 1) {
      state.products.push({
        localId: `p-${i}`,
        name: `Item ${i}`,
        price: '99',
        description: 'test',
        confirmed: true,
      });
    }
    const msg = onboardingProductLimitMessage(state);
    assert.ok(msg);
    assert.match(msg!, /Free/i);
  });
});