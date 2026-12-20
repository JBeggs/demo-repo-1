import assert from 'node:assert/strict';
import { describe, it, afterEach } from 'node:test';
import { mergeCommerceSettings } from '@/lib/site-config-commerce';
import { effectiveStorefrontCommerce } from './storefront-commerce-effective';

describe('effectiveStorefrontCommerce', () => {
  const prevMock = process.env.MOCK_API;
  const prevPubMock = process.env.NEXT_PUBLIC_MOCK_API;
  const prevPfId = process.env.PAYFAST_MERCHANT_ID;
  const prevPfKey = process.env.PAYFAST_MERCHANT_KEY;

  afterEach(() => {
    if (prevMock === undefined) delete process.env.MOCK_API;
    else process.env.MOCK_API = prevMock;
    if (prevPubMock === undefined) delete process.env.NEXT_PUBLIC_MOCK_API;
    else process.env.NEXT_PUBLIC_MOCK_API = prevPubMock;
    if (prevPfId === undefined) delete process.env.PAYFAST_MERCHANT_ID;
    else process.env.PAYFAST_MERCHANT_ID = prevPfId;
    if (prevPfKey === undefined) delete process.env.PAYFAST_MERCHANT_KEY;
    else process.env.PAYFAST_MERCHANT_KEY = prevPfKey;
  });

  it('falls back to enquiry when online checkout on but no gateway keys', () => {
    delete process.env.PAYFAST_MERCHANT_ID;
    delete process.env.PAYFAST_MERCHANT_KEY;
    process.env.MOCK_API = 'false';
    process.env.NEXT_PUBLIC_MOCK_API = 'false';
    const base = mergeCommerceSettings({
      onlineCheckoutEnabled: true,
      whatsappEmailEnquiriesEnabled: false,
      paymentProviders: ['cash', 'yoco', 'payfast'],
    });
    const effective = effectiveStorefrontCommerce(base);
    assert.equal(effective.onlineCheckoutEnabled, false);
    assert.equal(effective.whatsappEmailEnquiriesEnabled, true);
    assert.ok(!effective.paymentProviders.includes('yoco'));
  });
});