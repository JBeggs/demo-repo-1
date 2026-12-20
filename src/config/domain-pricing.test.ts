import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  customerDomainPriceZarPerYear,
  DOMAIN_MARKUP,
  DOMAIN_SUPPLIER_PRICES_ZAR_PER_YEAR,
  roundZarCents,
} from './domain-pricing';
import { quoteCustomDomain } from '@/lib/onboarding/custom-domain-quote';

describe('domain pricing', () => {
  it('uses DOMAIN_MARKUP 20% on supplier prices', () => {
    assert.equal(DOMAIN_MARKUP, 0.2);
    const cases: [string, number][] = [
      ['co.za', 118.8],
      ['com', 322.8],
      ['online', 36],
      ['africa', 238.8],
      ['trade', 142.8],
    ];
    for (const [tld, expected] of cases) {
      const supplier = DOMAIN_SUPPLIER_PRICES_ZAR_PER_YEAR[tld];
      assert.equal(
        customerDomainPriceZarPerYear(tld),
        roundZarCents(supplier * 1.2),
        tld
      );
      assert.equal(customerDomainPriceZarPerYear(tld), expected, tld);
    }
  });

  it('detects supported TLDs and rejects unknown endings', () => {
    const ok = quoteCustomDomain('www.sunrise.co.za');
    assert.equal(ok.ok, true);
    if (ok.ok) {
      assert.equal(ok.quote.tld, 'co.za');
      assert.equal(ok.quote.priceZar, 118.8);
    }
    const bad = quoteCustomDomain('shop.example.io');
    assert.equal(bad.ok, false);
    if (!bad.ok) assert.equal(bad.error, 'unsupported_tld');
  });
});