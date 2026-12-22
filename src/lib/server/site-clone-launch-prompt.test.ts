import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildClonePrompt } from './site-clone-launch-prompt';
import type { SiteBlueprint } from './site-clone-analyzer';

const blueprint: SiteBlueprint = {
  url: 'https://example.com',
  title: 'Example',
  metaDescription: 'Desc',
  navItems: ['Home', 'About'],
  headings: [{ level: 1, text: 'Hello' }],
  colorHints: ['#111'],
  fontFamilies: ['sans'],
  layoutHints: ['hero'],
  pages: [
    {
      url: 'https://example.com',
      path: '/',
      title: 'Example',
      metaDescription: 'Desc',
      headings: [{ level: 1, text: 'Hello' }],
      bodyText: 'Welcome to our shop with quality goods.',
      images: [{ src: 'https://example.com/a.png', alt: 'Hero' }],
    },
    {
      url: 'https://example.com/about',
      path: '/about',
      title: 'About Us',
      metaDescription: 'Our story',
      headings: [{ level: 2, text: 'Story' }],
      bodyText: 'We started in 1999.',
      images: [],
    },
  ],
  contactInfo: {
    emails: ['hello@example.com'],
    phones: ['555-0100'],
    socialLinks: ['https://facebook.com/example'],
  },
  crawlErrors: [{ url: 'https://example.com/missing', message: 'Server returned 404' }],
};

describe('buildClonePrompt', () => {
  it('includes companyId and site-config instructions', () => {
    const prompt = buildClonePrompt(
      blueprint,
      'Owner notes here',
      'company-abc-123',
      'acme-shop'
    );
    assert.match(prompt, /Company ID: company-abc-123/);
    assert.match(prompt, /Company slug: acme-shop/);
    assert.match(prompt, /"configured": true/);
    assert.match(prompt, /"companyId": "company-abc-123"/);
    assert.match(prompt, /"companySlug": "acme-shop"/);
    assert.match(prompt, /Owner notes here/);
  });

  it('includes multi-page paths, body copy, contact, and crawl errors', () => {
    const prompt = buildClonePrompt(blueprint, '', 'co', 'slug');
    assert.match(prompt, /Pages crawled: 2/);
    assert.match(prompt, /### \/about/);
    assert.match(prompt, /We started in 1999/);
    assert.match(prompt, /hello@example.com/);
    assert.match(prompt, /555-0100/);
    assert.match(prompt, /facebook\.com\/example/);
    assert.match(prompt, /Server returned 404/);
    assert.match(prompt, /Welcome to our shop/);
  });
});