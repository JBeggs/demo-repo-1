import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ANNUAL_PRICE_MULTIPLIER,
  SETUP_FEE_ANNUAL_DISCOUNT_PERCENT,
  SETUP_FEE_ANNUAL_ZAR,
  SETUP_FEE_ZAR,
  planAnnualPriceZar,
  planCheckoutPriceBreakdown,
  planPriceZarForInterval,
  setupFeeZarForPlan,
} from './billing-checkout';

describe('billing checkout prices', () => {
  it('annual is 10× monthly for paid plans', () => {
    assert.equal(ANNUAL_PRICE_MULTIPLIER, 10);
    assert.equal(planAnnualPriceZar('start'), 990);
    assert.equal(planAnnualPriceZar('grow'), 2490);
    assert.equal(planAnnualPriceZar('business'), 4490);
    assert.equal(planAnnualPriceZar('news'), 12980);
    assert.equal(planPriceZarForInterval('start', 'annual'), 990);
    assert.equal(planPriceZarForInterval('start', 'monthly'), 99);
  });

  it('setup fee: R0 free; R1000 monthly paid; R800 annual paid (20% off)', () => {
    assert.equal(SETUP_FEE_ZAR, 1000);
    assert.equal(SETUP_FEE_ANNUAL_DISCOUNT_PERCENT, 20);
    assert.equal(SETUP_FEE_ANNUAL_ZAR, 800);
    assert.equal(setupFeeZarForPlan('free', 'monthly'), 0);
    assert.equal(setupFeeZarForPlan('free', 'annual'), 0);
    for (const id of ['start', 'grow', 'business', 'news'] as const) {
      assert.equal(setupFeeZarForPlan(id, 'monthly'), 1000);
      assert.equal(setupFeeZarForPlan(id, 'annual'), 800);
    }
  });

  it('planCheckoutPriceBreakdown matches recurring and setup fee', () => {
    const startMonthly = planCheckoutPriceBreakdown('start', 'monthly');
    assert.deepEqual(startMonthly, {
      plan_id: 'start',
      interval: 'monthly',
      plan_recurring_zar: 99,
      setup_fee_zar: 1000,
    });
    const growAnnual = planCheckoutPriceBreakdown('grow', 'annual');
    assert.equal(growAnnual.plan_recurring_zar, 2490);
    assert.equal(growAnnual.setup_fee_zar, 800);
  });
});