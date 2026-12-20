import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SiteConfig } from '@/lib/site-config';
import { ownerChangeSetSchema } from './owner-change-schema';
import { ownerTabPrompt } from './owner-tab-prompts';
import { proposeOwnerChanges } from './owner-ai';
import { changeSetDeploys } from '@/components/owner/owner-change-preview';
import { articleDraftText } from '@/components/owner/owner-change-preview';

const config = { name: 'Honey Co', tagline: 'Raw honey', about: 'We keep bees.' } as SiteConfig;

describe('blog AI prompt', () => {
  const prompt = ownerTabPrompt('blog', config);

  it('is about blog posts and names the fields it fills', () => {
    for (const word of ['Blog section', 'title', 'excerpt', 'tags', 'draft', 'cover image', 'Honey Co']) {
      assert.ok(prompt.toLowerCase().includes(word.toLowerCase()), word);
    }
  });

  it('has no product rules and tells the model not to invent facts or image links', () => {
    assert.ok(!/Product rules|"remove"|useDefaultImage|existing products/i.test(prompt));
    assert.ok(/never invent/i.test(prompt));
    assert.ok(/Never make up a link/i.test(prompt));
  });
});

describe('blog post change set', () => {
  const base = { summary: 'Add post', articles: [{ action: 'create', title: 'T', content: '<p>x</p>' }] };

  it('accepts tags and an https cover image, defaulting to published when no status is given', () => {
    const parsed = ownerChangeSetSchema.parse({
      ...base,
      articles: [{ ...base.articles[0], tags: ['honey', 'spring'], heroImageUrl: 'https://example.com/a.jpg' }],
    });
    assert.deepEqual(parsed.articles?.[0].tags, ['honey', 'spring']);
    assert.equal(parsed.articles?.[0].heroImageUrl, 'https://example.com/a.jpg');
  });

  it('rejects an http cover image and too many tags', () => {
    assert.throws(() =>
      ownerChangeSetSchema.parse({ ...base, articles: [{ ...base.articles[0], heroImageUrl: 'http://example.com/a.jpg' }] })
    );
    assert.throws(() =>
      ownerChangeSetSchema.parse({ ...base, articles: [{ ...base.articles[0], tags: Array.from({ length: 9 }, (_, i) => 't' + i) }] })
    );
  });
});

describe('articleDraftText', () => {
  it('turns the draft HTML into plain text for the preview', () => {
    const text = articleDraftText('<h2>Hi</h2><p>One &amp; two</p><ul><li>a</li><li>b</li></ul><script>x</script>');
    assert.ok(text.includes('One & two'));
    assert.ok(!text.includes('<'));
  });
});

describe('typed shorthand per section', () => {
  const ask = (message: string, editorTab: 'blog' | 'brand') =>
    proposeOwnerChanges({ message, language: 'en', config, history: [], editorTab });

  it('does not turn "a blog post about X" into an About-page change in the Blog section', async () => {
    const r = await ask('Write a blog post about spring honey', 'blog');
    assert.equal(r.changeSet, null);
  });

  it('still reads the blog shorthand in the Blog section', async () => {
    const r = await ask('Add blog post: Welcome: Thanks for visiting!', 'blog');
    assert.equal(r.changeSet?.articles?.[0].title, 'Welcome');
  });

  it('keeps the About shorthand in other sections', async () => {
    const r = await ask('Update about: We bake bread.', 'brand');
    assert.equal(r.changeSet?.siteConfig?.about, 'We bake bread.');
  });
});

describe('heroes AI prompt and change set', () => {
  const prompt = ownerTabPrompt('pages', { ...config, pageHeroes: { home: { heading: 'Sweet and local' } } } as SiteConfig);

  it('lists the current heroes and states the hero limits', () => {
    for (const s of ['Pages and heroes section', 'Current heroes', 'home: heading "Sweet and local"', '60 characters', '140 characters', 'does not deploy', 'Hero image idea']) {
      assert.ok(prompt.includes(s), s);
    }
    assert.ok(!/Product rules|useDefaultImage/.test(prompt));
  });

  it('accepts hero text per page and rejects unknown pages, empty heroes and unsafe links', () => {
    const ok = ownerChangeSetSchema.parse({
      summary: 'Hero',
      pageHeroes: { home: { heading: 'H', subline: 'S', buttonLabel: 'Shop', buttonHref: '/shop' } },
    });
    assert.equal(ok.pageHeroes?.home?.buttonHref, '/shop');
    assert.throws(() => ownerChangeSetSchema.parse({ summary: 'x', pageHeroes: { nope: { heading: 'H' } } }));
    assert.throws(() => ownerChangeSetSchema.parse({ summary: 'x', pageHeroes: { home: {} } }));
    assert.throws(() => ownerChangeSetSchema.parse({ summary: 'x', pageHeroes: { home: { buttonHref: 'javascript:alert(1)' } } }));
    assert.throws(() => ownerChangeSetSchema.parse({ summary: 'x', pageHeroes: { home: { imageUrl: 'http://a.test/x.png' } } }));
  });

  it('only a hero-only change skips the deploy', () => {
    const hero = ownerChangeSetSchema.parse({ summary: 'h', pageHeroes: { home: { heading: 'H' } } });
    assert.equal(changeSetDeploys(hero), false);
    assert.equal(changeSetDeploys({ ...hero, siteConfig: { tagline: 'T' } }), true);
    assert.equal(changeSetDeploys({ summary: 'x', siteConfig: { tagline: 'T' } }), true);
  });
});

describe('pages AI prompt', () => {
  const prompt = ownerTabPrompt('pages', { ...config, about: 'We keep bees on a farm outside town.' } as SiteConfig);

  it('covers About story, tagline, outlines, titles and section copy, with the current About story', () => {
    for (const s of ['About story', 'first person plural', 'Page outline', 'Page title ideas', 'Section copy', 'We keep bees on a farm outside town.', 'Never invent', 'deploys the site']) {
      assert.ok(prompt.includes(s), s);
    }
  });

  it('accepts an About story and tagline change and still rejects non-string values', () => {
    const ok = ownerChangeSetSchema.parse({ summary: 'About', siteConfig: { about: 'We bake.', tagline: 'Fresh daily' } });
    assert.equal(ok.siteConfig?.tagline, 'Fresh daily');
    assert.throws(() => ownerChangeSetSchema.parse({ summary: 'x', siteConfig: { about: 5 } }));
  });
});

describe('payments AI prompt', () => {
  const prompt = ownerTabPrompt('payments', {
    ...config,
    commerce: { paymentProviders: ['yoco', 'cash'], flatRateShippingZar: 89, collectionEnabled: true },
  } as SiteConfig);

  it('lists the current settings and the rules about secrets and settings changes', () => {
    for (const s of ['Payment methods: yoco, cash', 'Flat-rate shipping: R89', 'Collection: allowed', 'Never ask for, accept or repeat', 'always set changeSet to null', 'Do not state fees']) {
      assert.ok(prompt.includes(s), s);
    }
  });

  it('says free delivery when the flat rate is 0', () => {
    const free = ownerTabPrompt('payments', config);
    assert.ok(free.includes('R0 (free delivery)'));
  });

  it('has no product rules or change-set examples', () => {
    assert.ok(!/Product rules/.test(prompt));
  });
});
