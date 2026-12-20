import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SiteConfig } from '@/lib/site-config';
import { auditSeo, seoAuditText } from './owner-seo-audit';
import { ownerTabPrompt } from './owner-tab-prompts';

function cfg(extra: Partial<SiteConfig>): SiteConfig {
  return { name: 'Honey Co', siteMode: 'commerce', configured: true, ...extra } as SiteConfig;
}
const good = 'A'.repeat(40);
const goodDesc = 'B'.repeat(120);

describe('auditSeo', () => {
  it('flags missing text on every page and a missing share image on home', () => {
    const home = auditSeo(cfg({})).find((a) => a.page === 'home')!;
    const kinds = home.findings.map((f) => `${f.field}:${f.problem}`);
    assert.deepEqual(kinds.sort(), ['description:missing', 'image:missing', 'title:missing']);
  });

  it('flags titles over 60 and descriptions outside 70 to 160, and passes good text', () => {
    const audits = auditSeo(
      cfg({
        logoUrl: 'https://x.test/logo.png',
        pageSeo: {
          home: { title: good, metaDescription: goodDesc },
          shop: { title: 'T'.repeat(61), metaDescription: 'short' },
          contact: { title: 'C'.repeat(30), metaDescription: 'D'.repeat(161) },
        },
      })
    );
    const by = (p: string) => audits.find((a) => a.page === p)!.findings.map((f) => `${f.field}:${f.problem}`);
    assert.deepEqual(by('home'), []);
    assert.deepEqual(by('shop'), ['title:too long', 'description:too short']);
    assert.deepEqual(by('contact'), ['description:too long']);
  });

  it('reads the older home title and description, and flags duplicates and noindex', () => {
    const audits = auditSeo(
      cfg({
        logoUrl: 'https://x.test/logo.png',
        seo: { siteTitle: good, metaDescription: goodDesc, noIndex: true },
        pageSeo: { shop: { title: good, metaDescription: goodDesc } },
      })
    );
    const home = audits.find((a) => a.page === 'home')!.findings.map((f) => `${f.field}:${f.problem}`);
    assert.deepEqual(home.sort(), ['index:hidden', 'title:duplicate']);
    assert.deepEqual(audits.find((a) => a.page === 'shop')!.findings.map((f) => f.problem), ['duplicate']);
  });

  it('writes one plain line per page for the prompt', () => {
    const text = seoAuditText(cfg({ pageSeo: { home: { title: good } } }));
    assert.ok(text.includes('- Home page: title "' + good + '" (40); description none.'));
    assert.ok(text.includes('description not set'));
  });
});

describe('SEO AI prompt', () => {
  const prompt = ownerTabPrompt('seo', cfg({ pageSeo: { home: { title: good } } }));

  it('states the limits, the counts rule and that nothing is saved from the chat', () => {
    for (const s of ['SEO section', '60 characters', '70 to 160', 'changeSet is always null', 'Honey Co', 'meta keywords', 'SEO audit']) {
      assert.ok(prompt.includes(s), s);
    }
  });

  it('has no product rules', () => {
    assert.ok(!/Product rules|useDefaultImage/.test(prompt));
  });
});
