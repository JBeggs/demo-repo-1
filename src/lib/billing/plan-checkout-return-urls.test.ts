import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { planCheckoutReturnUrls } from './plan-checkout-return-urls';

describe('planCheckoutReturnUrls', () => {
  it('builds owner billing_return success and cancel URLs', () => {
    const urls = planCheckoutReturnUrls('https://my-site.test/');
    assert.equal(
      urls.success_url,
      'https://my-site.test/owner?billing_return=1&checkout_id={CHECKOUT_ID}'
    );
    assert.equal(urls.cancel_url, 'https://my-site.test/owner#owner-plan-upgrade');
  });
});