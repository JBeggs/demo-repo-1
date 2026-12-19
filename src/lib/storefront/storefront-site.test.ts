import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { freshOnboardingSiteConfig } from './onboarding-site-fixture';
import {
  monogramFromName,
  paymentFooterLine,
  pickHeroImageSrc,
  pickLogoSrc,
  policyPageEnabled,
  trimBrandImageSrc,
} from './storefront-site';
import { resolveCommerceForSite } from '@/lib/commerce/resolve-storefront';

describe('storefront-site', () => {
  it('trims brand image sources and omits placeholders', () => {
    assert.equal(trimBrandImageSrc(''), undefined);
    assert.equal(trimBrandImageSrc('  '), undefined);
    assert.equal(trimBrandImageSrc('/logo.png'), '/logo.png');
    assert.equal(
      pickLogoSrc({ logoUrl: ' https://x.test/l.png ' }),
      'https://x.test/l.png'
    );
    assert.equal(
      pickHeroImageSrc({ heroImageUrl: '', seo: { ogImageUrl: '  ' } }),
      undefined
    );
    assert.equal(
      pickHeroImageSrc({ heroImageUrl: '/hero.jpg', seo: { ogImageUrl: '/og.png' } }),
      '/hero.jpg'
    );
    assert.equal(monogramFromName('Golden Karoo Honey'), 'GK');
  });

  it('hides policy pages unless consented', () => {
    const config = freshOnboardingSiteConfig({
      featureConsent: { storefront_shipping_page: false },
    });
    assert.equal(policyPageEnabled(config, 'shipping'), false);
    const on = freshOnboardingSiteConfig({
      featureConsent: { storefront_shipping_page: true },
    });
    assert.equal(policyPageEnabled(on, 'shipping'), true);
  });

  it('payment footer line only when card checkout configured', () => {
    const free = freshOnboardingSiteConfig({ billingPlanId: 'free' });
    assert.equal(paymentFooterLine(free), null);
    const paid = freshOnboardingSiteConfig({
      billingPlanId: 'start',
      featureConsent: { online_card_checkout: true },
      commerce: resolveCommerceForSite(
        freshOnboardingSiteConfig({
          billingPlanId: 'start',
          featureConsent: { online_card_checkout: true },
        })
      ),
    });
    paid.commerce = {
      ...paid.commerce!,
      onlineCheckoutEnabled: true,
      paymentProviders: ['cash', 'yoco'],
    };
    assert.match(paymentFooterLine(paid) || '', /Yoco/);
  });
});