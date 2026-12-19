import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ANNUAL_PRICE_MULTIPLIER,
  planAnnualPriceZar,
  planPriceZarForInterval,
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
});