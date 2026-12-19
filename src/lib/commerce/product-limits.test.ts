import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  assertCanAddProducts,
  buildProductLimitSnapshot,
  productLimitForPlan,
} from './product-limits';

describe('product limits', () => {
  it('maps plan caps from plan-features', () => {
    assert.equal(productLimitForPlan('free'), 10);
    assert.equal(productLimitForPlan('start'), 50);
    assert.equal(productLimitForPlan('grow'), 300);
    assert.equal(productLimitForPlan('business'), 2000);
    assert.equal(productLimitForPlan('news'), 500);
  });

  it('allows create when under cap', () => {
    assert.equal(assertCanAddProducts('free', 9, 1), null);
    assert.equal(assertCanAddProducts('start', 49, 1), null);
  });

  it('blocks create when at or over cap', () => {
    const block = assertCanAddProducts('free', 10, 1);
    assert.ok(block);
    assert.equal(block.code, 'product_limit_exceeded');
    assert.match(block.message, /10 products/);
    assert.equal(block.upgradePlanId, 'start');
  });

  it('builds snapshot remaining count', () => {
    const snap = buildProductLimitSnapshot('grow', 298);
    assert.equal(snap.remaining, 2);
    assert.equal(snap.atLimit, false);
    assert.equal(buildProductLimitSnapshot('grow', 300).atLimit, true);
  });
});