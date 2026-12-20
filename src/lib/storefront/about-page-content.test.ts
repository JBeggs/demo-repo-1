import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildAboutPageSections, aboutHeroIntroDistinct } from './about-page-content';
import type { SiteConfig } from '@/lib/site-config';

function baseConfig(overrides: Partial<SiteConfig> = {}): SiteConfig {
  return {
    version: 1,
    configured: true,
    companyId: '00000000-0000-4000-8000-000000000101',
    companySlug: 'demo',
    billingPlanId: 'grow',
    layout: 'modern',
    brandColor: '#4F46E5',
    logoUrl: '',
    name: 'Lantern Studio',
    description: 'Handmade ceramics.',
    contact: {},
    productRefs: [],
    featureConsent: { storefront_about_page: true },
    pageContent: {
      about: {
        heading: 'About Lantern Studio',
        intro: 'Small-batch ceramics from our valley kiln.',
      },
    },
    about: 'We have thrown pots here since 2012. Every piece is glazed by hand.',
    ...overrides,
  } as SiteConfig;
}

describe('about page content', () => {
  it('keeps heading and intro different from story body (B4h)', () => {
    const { hero, sections } = buildAboutPageSections(baseConfig());
    assert.notEqual(hero.heading, hero.subline);
    assert.ok(hero.subline?.includes('kiln'));
    const story = sections.find((s) => s.id === 'story');
    assert.ok(story && 'body' in story);
    assert.match(story.body, /2012/);
  });

  it('drops intro when it duplicates about body', () => {
    const cfg = baseConfig({
      pageContent: { about: { heading: 'About us', intro: 'Same text.' } },
      about: 'Same text.',
    });
    const intro = aboutHeroIntroDistinct('About us', 'Same text.', 'Same text.');
    assert.equal(intro, undefined);
  });
});