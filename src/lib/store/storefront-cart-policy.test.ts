import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  enquiryCheckoutOnly,
  storefrontCartEnabled,
} from './storefront-cart-policy';

describe('storefront cart policy', () => {
  it('enables cart when checkout or enquiries is on', () => {
    assert.equal(storefrontCartEnabled({ onlineCheckoutEnabled: false, whatsappEmailEnquiriesEnabled: false }), false);
    assert.equal(storefrontCartEnabled({ onlineCheckoutEnabled: true, whatsappEmailEnquiriesEnabled: false }), true);
    assert.equal(storefrontCartEnabled({ onlineCheckoutEnabled: false, whatsappEmailEnquiriesEnabled: true }), true);
  });

  it('detects enquiry-only checkout', () => {
    assert.equal(enquiryCheckoutOnly({ onlineCheckoutEnabled: false, whatsappEmailEnquiriesEnabled: true }), true);
    assert.equal(enquiryCheckoutOnly({ onlineCheckoutEnabled: true, whatsappEmailEnquiriesEnabled: true }), false);
  });
});