import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildSiteConfig } from '@/lib/site-config';
import { ownerSeoPagesForConfig } from '@/lib/seo/page-seo';
import { resolveStorefrontPageHero } from '@/lib/seo/page-hero-content';

describe('page hero content', () => {
  const base = buildSiteConfig({
    company: { id: 'c', slug: 's', name: 'Bakery Co', email: 'a@b.c' },
    layout: 'modern',
    brandColor: '#2563EB',
    productRefs: [],
    featureConsent: { storefront_contact_form: true },
  });

  it('always includes contact in hero-enabled pages when route exists', () => {
    const pages = ownerSeoPagesForConfig(base).filter((p) => p !== 'defaults');
    assert.ok(pages.includes('contact'));
    const hero = resolveStorefrontPageHero(base, 'contact');
    assert.match(hero.heading, /Contact/i);
  });

  it('prefers overlay heroes over legacy page content', () => {
    const config = {
      ...base,
      pageContent: { shop: { heading: 'Legacy', intro: 'Old' } },
      pageHeroes: { shop: { heading: 'Overlay title', subline: 'New line' } },
    };
    const hero = resolveStorefrontPageHero(config, 'shop');
    assert.equal(hero.heading, 'Overlay title');
    assert.equal(hero.subline, 'New line');
  });
});