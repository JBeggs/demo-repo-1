import assert from 'node:assert/strict';
import { describe, it, beforeEach, afterEach } from 'node:test';
import { mockBackend } from './mock-backend';

process.env.MOCK_API = 'true';

describe('mock billing plan checkout', () => {
  const companyId = '00000000-0000-4000-8000-000000000099';

  beforeEach(() => {
    mockBackend.resetForTests();
  });

  afterEach(() => {
    delete process.env.MOCK_API;
  });

  it('rejects unsupported TLD with 400', () => {
    const result = mockBackend.billingPlanCheckout(companyId, {
      plan_id: 'start',
      interval: 'monthly',
      domain: { domain: 'shop', tld: 'invalid' },
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.status, 400);
      assert.match(result.error, /Unsupported/i);
    }
  });

  it('sets pending_checkout then completes on billingPlanGet with checkout_id', () => {
    const started = mockBackend.billingPlanCheckout(companyId, {
      plan_id: 'grow',
      interval: 'annual',
      success_url: 'https://tenant.test/owner?billing_return=1',
      cancel_url: 'https://tenant.test/owner#owner-plan-upgrade',
    });
    assert.match(started.ok ? started.redirect_url : '', /billing_return=1/);
    assert.equal(started.ok, true);
    if (!started.ok) return;
    assert.equal(started.plan_amount_zar, 2490);
    assert.equal(started.setup_fee_zar, 800);
    assert.equal(started.setup_fee_already_paid, false);
    const pending = mockBackend.billingPlanGet(companyId);
    assert.ok(pending.pending_checkout);
    assert.equal(pending.pending_checkout?.plan_id, 'grow');
    const done = mockBackend.billingPlanGet(companyId, started.checkout_id);
    assert.equal(done.pending_checkout, null);
    assert.equal(done.plan_id, 'grow');
    assert.equal(done.interval, 'annual');
  });
});