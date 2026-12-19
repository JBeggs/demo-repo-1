import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { newsBrowseFooterLinks, newsSectionFooterLinks } from './storefront-site';

describe('news footer links', () => {
  it('lists owner sections', () => {
    const links = newsSectionFooterLinks({
      news: {
        sections: [
          { slug: 'local', name: 'Local', color: '#000' },
          { slug: 'sport', name: 'Sport', color: '#000' },
        ],
        editors: [],
      },
    });
    assert.deepEqual(
      links.map((l) => l.href),
      ['/category/local', '/category/sport']
    );
  });

  it('browse links omit policy pages without consent', () => {
    const links = newsBrowseFooterLinks({ billingPlanId: 'news', featureConsent: {} });
    assert.deepEqual(
      links.map((l) => l.label),
      ['All stories', 'Search', 'Contact']
    );
  });

  it('browse links include FAQ when consented', () => {
    const links = newsBrowseFooterLinks({
      billingPlanId: 'news',
      featureConsent: { storefront_faq_page: true },
    });
    assert.ok(links.some((l) => l.href === '/faq'));
  });
});