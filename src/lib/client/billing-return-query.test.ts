import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { billingReturnMode } from './billing-return-query';

describe('billingReturnMode', () => {
  it('detects success and cancel query params', () => {
    assert.equal(
      billingReturnMode(new URLSearchParams('billing_return=1')),
      'success'
    );
    assert.equal(
      billingReturnMode(new URLSearchParams('billing_return=0')),
      'cancel'
    );
    assert.equal(billingReturnMode(new URLSearchParams('plan=success')), 'success');
    assert.equal(billingReturnMode(new URLSearchParams()), null);
  });
});