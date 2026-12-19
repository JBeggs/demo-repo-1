import assert from 'node:assert/strict';
import { describe, it, afterEach } from 'node:test';
import {
  payfastMerchantKeysConfigured,
  providersNeedingMerchantSetup,
  yocoMerchantKeysConfigured,
} from './payment-provider-credentials';

describe('payment-provider-credentials', () => {
  const prevPayfastId = process.env.PAYFAST_MERCHANT_ID;
  const prevPayfastKey = process.env.PAYFAST_MERCHANT_KEY;
  const prevYoco = process.env.YOCO_SECRET_KEY;
  const prevMock = process.env.MOCK_API;
  const prevPubMock = process.env.NEXT_PUBLIC_MOCK_API;

  afterEach(() => {
    if (prevPayfastId === undefined) delete process.env.PAYFAST_MERCHANT_ID;
    else process.env.PAYFAST_MERCHANT_ID = prevPayfastId;
    if (prevPayfastKey === undefined) delete process.env.PAYFAST_MERCHANT_KEY;
    else process.env.PAYFAST_MERCHANT_KEY = prevPayfastKey;
    if (prevYoco === undefined) delete process.env.YOCO_SECRET_KEY;
    else process.env.YOCO_SECRET_KEY = prevYoco;
    if (prevMock === undefined) delete process.env.MOCK_API;
    else process.env.MOCK_API = prevMock;
    if (prevPubMock === undefined) delete process.env.NEXT_PUBLIC_MOCK_API;
    else process.env.NEXT_PUBLIC_MOCK_API = prevPubMock;
  });

  it('detects missing PayFast keys', () => {
    delete process.env.PAYFAST_MERCHANT_ID;
    delete process.env.PAYFAST_MERCHANT_KEY;
    process.env.MOCK_API = 'false';
    process.env.NEXT_PUBLIC_MOCK_API = 'false';
    assert.equal(payfastMerchantKeysConfigured(), false);
    assert.equal(payfastMerchantKeysConfigured({ allowMockCheckout: true }), false);
  });

  it('allows mock checkout without keys when MOCK_API', () => {
    delete process.env.PAYFAST_MERCHANT_ID;
    process.env.MOCK_API = 'true';
    assert.equal(payfastMerchantKeysConfigured({ allowMockCheckout: true }), true);
    assert.equal(payfastMerchantKeysConfigured(), false);
  });

  it('lists providers needing setup for owner (no mock bypass)', () => {
    delete process.env.YOCO_SECRET_KEY;
    delete process.env.PAYFAST_MERCHANT_ID;
    process.env.MOCK_API = 'true';
    process.env.NEXT_PUBLIC_MOCK_API = 'true';
    const pending = providersNeedingMerchantSetup(['yoco', 'payfast'], true);
    assert.deepEqual(pending, ['yoco', 'payfast']);
  });

  it('yoco configured when secret set', () => {
    process.env.YOCO_SECRET_KEY = 'sk_test_x';
    assert.equal(yocoMerchantKeysConfigured(), true);
  });
});