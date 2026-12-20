import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  checkoutEnabledForPlan,
  paymentProvidersForPlan,
  PLAN_FEATURES,
  SITE_RESET_PRICING_COPY,
} from './plan-features';
import { commerceSettingsForBillingPlan } from '@/lib/commerce/plan-commerce';

describe('plan feature gates', () => {
  it('free has no online checkout providers except cash', () => {
    assert.equal(checkoutEnabledForPlan('free'), false);
    assert.deepEqual(paymentProvidersForPlan('free'), ['cash']);
    const commerce = commerceSettingsForBillingPlan('free');
    assert.equal(commerce.onlineCheckoutEnabled, false);
  });

  it('documents paid site reset once-off fee', () => {
    assert.ok(SITE_RESET_PRICING_COPY.includes('Site reset after launch'));
    assert.ok(SITE_RESET_PRICING_COPY.includes('500'));
  });

  it('start includes yoco only when PayFast UI is disabled', () => {
    assert.equal(checkoutEnabledForPlan('start'), true);
    assert.ok(paymentProvidersForPlan('start').includes('yoco'));
    assert.ok(!paymentProvidersForPlan('start').includes('payfast'));
    assert.equal(PLAN_FEATURES.free.maxProducts, 10);
    assert.equal(PLAN_FEATURES.grow.maxProducts, 300);
    assert.equal(PLAN_FEATURES.business.maxSites, 1);
  });
});