import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { storefrontCartEnabled } from './storefront-cart-policy';

describe('cart provider mount policy', () => {
  it('skips cart API fetch when cart is disabled for the site', () => {
    assert.equal(
      storefrontCartEnabled({ onlineCheckoutEnabled: false, whatsappEmailEnquiriesEnabled: false }),
      false
    );
  });

  it('allows cart API fetch when checkout or enquiry handoff is enabled', () => {
    assert.equal(
      storefrontCartEnabled({ onlineCheckoutEnabled: true, whatsappEmailEnquiriesEnabled: false }),
      true
    );
  });
});