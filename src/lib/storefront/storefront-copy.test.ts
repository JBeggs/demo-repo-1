import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildSiteConfig } from '@/lib/site-config';
import {
  contactHeroDefaultSubline,
  defaultDescriptionForStorefrontPage,
  homeHeroDefaultHeading,
  shopHeroDefaultSubline,
} from '@/lib/storefront/storefront-copy';

describe('storefront copy defaults', () => {
  const base = buildSiteConfig({
    company: { id: 'c', slug: 's', name: 'River Market', email: 'a@b.c' },
    layout: 'modern',
    brandColor: '#2563EB',
    productRefs: [],
    tagline: 'Fresh local goods',
  });

  it('home heading is a value proposition, not only the business name', () => {
    const heading = homeHeroDefaultHeading(base);
    assert.notEqual(heading, base.name);
    assert.match(heading, /River Market/);
  });

  it('contact and shop sublines avoid duplicated no-address boilerplate', () => {
    const contact = contactHeroDefaultSubline(base);
    assert.ok(!/Online only/i.test(contact));
    assert.ok(!/no street address/i.test(contact));
    const shop = shopHeroDefaultSubline(base);
    assert.ok(!/Your next step/i.test(shop));
  });

  it('defaultDescriptionForStorefrontPage prefers tagline on home', () => {
    assert.equal(defaultDescriptionForStorefrontPage(base, 'home'), 'Fresh local goods');
  });
});