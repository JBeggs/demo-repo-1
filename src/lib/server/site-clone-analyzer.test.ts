import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  validateCloneUrl,
  extractBlueprintFromHtml,
  discoverInternalPageUrls,
  resolveInternalCrawlUrl,
  resolveRedirectTarget,
  isNonHtmlAssetPath,
  shouldSkipCrawlHref,
  extractBodyTextFromHtml,
  extractContactInfoFromHtml,
  mergeContactInfo,
  isSameOriginUrl,
  isSocialProfileLink,
  normalizeImageSrc,
  analyzeSiteUrl,
  SiteCloneValidationError,
  SiteCloneFetchError,
  type SiteCloneFetchImpl,
} from './site-clone-analyzer';

// ---------------------------------------------------------------------------
// SSRF URL validation (synchronous path for numeric IPs; DNS cases need mocks)
// ---------------------------------------------------------------------------

describe('validateCloneUrl - protocol checks', () => {
  it('rejects ftp: URLs', async () => {
    await assert.rejects(
      () => validateCloneUrl('ftp://example.com/file'),
      (err: Error) => {
        assert.ok(err instanceof SiteCloneValidationError);
        assert.match(err.message, /http/);
        return true;
      }
    );
  });

  it('rejects javascript: URLs', async () => {
    await assert.rejects(
      () => validateCloneUrl('javascript:alert(1)'),
      (err: Error) => {
        assert.ok(err instanceof SiteCloneValidationError);
        return true;
      }
    );
  });

  it('rejects file: URLs', async () => {
    await assert.rejects(
      () => validateCloneUrl('file:///etc/passwd'),
      (err: Error) => {
        assert.ok(err instanceof SiteCloneValidationError);
        return true;
      }
    );
  });

  it('rejects completely malformed strings', async () => {
    await assert.rejects(
      () => validateCloneUrl('not a url at all'),
      (err: Error) => {
        assert.ok(err instanceof SiteCloneValidationError);
        return true;
      }
    );
  });
});

describe('validateCloneUrl - private IP blocking', () => {
  it('blocks 127.0.0.1 (loopback)', async () => {
    await assert.rejects(
      () => validateCloneUrl('http://127.0.0.1/'),
      (err: Error) => {
        assert.ok(err instanceof SiteCloneValidationError);
        assert.match(err.message, /private/);
        return true;
      }
    );
  });

  it('blocks 10.0.0.1 (RFC1918 class A)', async () => {
    await assert.rejects(
      () => validateCloneUrl('https://10.0.0.1/'),
      (err: Error) => {
        assert.ok(err instanceof SiteCloneValidationError);
        return true;
      }
    );
  });

  it('blocks 172.16.0.1 (RFC1918 class B)', async () => {
    await assert.rejects(
      () => validateCloneUrl('https://172.16.0.1/'),
      (err: Error) => {
        assert.ok(err instanceof SiteCloneValidationError);
        return true;
      }
    );
  });

  it('blocks 172.31.255.255 (RFC1918 class B boundary)', async () => {
    await assert.rejects(
      () => validateCloneUrl('https://172.31.255.255/'),
      (err: Error) => {
        assert.ok(err instanceof SiteCloneValidationError);
        return true;
      }
    );
  });

  it('allows 172.32.0.1 (outside RFC1918 class B)', async () => {
    // This one should NOT throw a validation error (DNS may fail but not SSRF block).
    // We just check the error type if any.
    try {
      await validateCloneUrl('https://172.32.0.1/');
      // If it resolved and returned, that is also fine (e.g. in a CI environment with routing).
    } catch (err) {
      // Must NOT be a SiteCloneValidationError about private IP.
      if (err instanceof SiteCloneValidationError) {
        assert.fail(`172.32.0.1 should not be blocked as private: ${(err as Error).message}`);
      }
    }
  });

  it('blocks 192.168.1.1 (RFC1918 class C)', async () => {
    await assert.rejects(
      () => validateCloneUrl('http://192.168.1.1/'),
      (err: Error) => {
        assert.ok(err instanceof SiteCloneValidationError);
        return true;
      }
    );
  });

  it('blocks 169.254.169.254 (AWS metadata)', async () => {
    await assert.rejects(
      () => validateCloneUrl('http://169.254.169.254/latest/meta-data/'),
      (err: Error) => {
        assert.ok(err instanceof SiteCloneValidationError);
        assert.match(err.message, /private/);
        return true;
      }
    );
  });

  it('blocks localhost hostname', async () => {
    await assert.rejects(
      () => validateCloneUrl('http://localhost/'),
      (err: Error) => {
        assert.ok(err instanceof SiteCloneValidationError);
        return true;
      }
    );
  });

  it('blocks ::1 (IPv6 loopback)', async () => {
    await assert.rejects(
      () => validateCloneUrl('http://[::1]/'),
      (err: Error) => {
        assert.ok(err instanceof SiteCloneValidationError);
        return true;
      }
    );
  });

  it('blocks fe80:: (IPv6 link-local)', async () => {
    await assert.rejects(
      () => validateCloneUrl('http://[fe80::1]/'),
      (err: Error) => {
        assert.ok(err instanceof SiteCloneValidationError);
        return true;
      }
    );
  });

  it('blocks fd00:: (IPv6 ULA)', async () => {
    await assert.rejects(
      () => validateCloneUrl('http://[fd00::1]/'),
      (err: Error) => {
        assert.ok(err instanceof SiteCloneValidationError);
        return true;
      }
    );
  });
});

// ---------------------------------------------------------------------------
// HTML blueprint extraction
// ---------------------------------------------------------------------------

describe('extractBlueprintFromHtml', () => {
  const minimalHtml = `<!DOCTYPE html>
<html>
<head>
  <title>Acme Widgets &amp; More</title>
  <meta name="description" content="The best widget shop in town.">
  <meta name="theme-color" content="#ff5500">
</head>
<body>
  <header>
    <nav>
      <a href="/">Home</a>
      <a href="/about">About</a>
      <a href="/shop">Shop</a>
    </nav>
  </header>
  <main>
    <section class="hero">
      <h1>Welcome to Acme Widgets</h1>
      <p>Quality widgets for every need.</p>
    </section>
    <section>
      <h2>Our Products</h2>
      <h3>Widget Alpha</h3>
      <h3>Widget Beta</h3>
    </section>
  </main>
  <footer>Footer content</footer>
  <style>
    :root {
      --primary-color: #3366cc;
      --secondary-color: #cc3300;
    }
    body { font-family: 'Inter', sans-serif; display: flex; }
    .hero { display: grid; color: #333333; }
  </style>
</body>
</html>`;

  it('extracts page title', () => {
    const bp = extractBlueprintFromHtml(minimalHtml, 'https://example.com');
    assert.equal(bp.title, 'Acme Widgets & More');
  });

  it('extracts meta description', () => {
    const bp = extractBlueprintFromHtml(minimalHtml, 'https://example.com');
    assert.equal(bp.metaDescription, 'The best widget shop in town.');
  });

  it('extracts navigation items', () => {
    const bp = extractBlueprintFromHtml(minimalHtml, 'https://example.com');
    assert.ok(bp.navItems.includes('Home'));
    assert.ok(bp.navItems.includes('About'));
    assert.ok(bp.navItems.includes('Shop'));
  });

  it('extracts h1/h2/h3 headings in order', () => {
    const bp = extractBlueprintFromHtml(minimalHtml, 'https://example.com');
    assert.equal(bp.headings[0].level, 1);
    assert.match(bp.headings[0].text, /Welcome/);
    assert.equal(bp.headings[1].level, 2);
    assert.match(bp.headings[1].text, /Products/);
  });

  it('extracts theme-color meta as a colour hint', () => {
    const bp = extractBlueprintFromHtml(minimalHtml, 'https://example.com');
    assert.ok(bp.colorHints.includes('#ff5500'), `colorHints: ${JSON.stringify(bp.colorHints)}`);
  });

  it('extracts CSS variable colour hints', () => {
    const bp = extractBlueprintFromHtml(minimalHtml, 'https://example.com');
    assert.ok(bp.colorHints.some((c) => c === '#3366cc' || c === '#cc3300' || c === '#333333'));
  });

  it('extracts font family hints', () => {
    const bp = extractBlueprintFromHtml(minimalHtml, 'https://example.com');
    assert.ok(bp.fontFamilies.some((f) => f.includes('Inter')), `fonts: ${JSON.stringify(bp.fontFamilies)}`);
  });

  it('detects layout hints', () => {
    const bp = extractBlueprintFromHtml(minimalHtml, 'https://example.com');
    assert.ok(bp.layoutHints.includes('has header'));
    assert.ok(bp.layoutHints.includes('has footer'));
    assert.ok(bp.layoutHints.includes('has navigation'));
    assert.ok(bp.layoutHints.includes('hero section detected'));
    assert.ok(bp.layoutHints.includes('uses CSS grid'));
    assert.ok(bp.layoutHints.includes('uses flexbox'));
  });

  it('returns empty strings/arrays for a blank page', () => {
    const bp = extractBlueprintFromHtml('<html><body></body></html>', 'https://example.com');
    assert.equal(bp.title, '');
    assert.equal(bp.metaDescription, '');
    assert.equal(bp.navItems.length, 0);
    assert.equal(bp.headings.length, 0);
    assert.equal(bp.pages.length, 1);
    assert.equal(bp.crawlErrors.length, 0);
  });

  it('includes body text and strips script/style content', () => {
    const html = `<html><body><main><h1>Hi</h1><p>Visible copy here.</p><script>ignore()</script><style>.x{}</style></main></body></html>`;
    const bp = extractBlueprintFromHtml(html, 'https://example.com');
    assert.match(bp.pages[0].bodyText, /Visible copy/);
    assert.ok(!bp.pages[0].bodyText.includes('ignore'));
  });

  it('extracts contact info from page content', () => {
    const html = `<html><body><p>Call us at (555) 123-4567 or email hello@acme.example</p>
      <a href="https://www.facebook.com/acme">FB</a></body></html>`;
    const bp = extractBlueprintFromHtml(html, 'https://example.com');
    assert.ok(bp.contactInfo.emails.includes('hello@acme.example'));
    assert.ok(bp.contactInfo.phones.some((p) => p.includes('555')));
    assert.ok(bp.contactInfo.socialLinks.some((l) => l.includes('facebook.com')));
  });
});

describe('discoverInternalPageUrls and link filters', () => {
  const origin = 'https://example.com';
  const pageUrl = 'https://example.com/';

  it('skips mailto, tel, hash, and asset paths', () => {
    assert.ok(shouldSkipCrawlHref('mailto:a@b.com'));
    assert.ok(shouldSkipCrawlHref('tel:+15551212'));
    assert.ok(shouldSkipCrawlHref('#section'));
    assert.ok(isNonHtmlAssetPath('/files/brochure.pdf'));
    assert.equal(resolveInternalCrawlUrl('/about', pageUrl, origin)?.pathname, '/about');
    assert.equal(resolveInternalCrawlUrl('https://other.com/x', pageUrl, origin), null);
    assert.equal(resolveInternalCrawlUrl('/photo.jpg', pageUrl, origin), null);
  });

  it('discovers nav, header, footer, and sitemap links (same origin only)', () => {
    const html = `<header><a href="/services">Services</a></header>
      <nav><a href="/about">About</a><a href="https://evil.com/x">Ext</a></nav>
      <footer><a href="/contact">Contact</a></footer>`;
    const sitemap = `<?xml version="1.0"?><urlset><loc>https://example.com/blog</loc></urlset>`;
    const urls = discoverInternalPageUrls(html, pageUrl, origin, sitemap);
    const paths = urls.map((u) => new URL(u).pathname);
    assert.ok(paths.includes('/services'));
    assert.ok(paths.includes('/about'));
    assert.ok(paths.includes('/contact'));
    assert.ok(paths.includes('/blog'));
    assert.ok(!paths.some((p) => p.includes('evil')));
  });

  it('isSameOriginUrl respects host', () => {
    assert.ok(isSameOriginUrl(new URL('https://example.com/a'), 'https://example.com'));
    assert.ok(!isSameOriginUrl(new URL('https://www.example.com/a'), 'https://example.com'));
  });
});

describe('extractBodyTextFromHtml and mergeContactInfo', () => {
  it('caps body text length', () => {
    const long = `<main>${'word '.repeat(500)}</main>`;
    const text = extractBodyTextFromHtml(long, 100);
    assert.ok(text.length <= 102);
    assert.ok(text.endsWith('…'));
  });

  it('mergeContactInfo dedupes values', () => {
    const merged = mergeContactInfo([
      { emails: ['a@b.com', 'a@b.com'], phones: ['1'], socialLinks: [] },
      { emails: ['c@d.com'], phones: ['1', '2'], socialLinks: ['https://x.com/y'] },
    ]);
    assert.deepEqual(merged.emails, ['a@b.com', 'c@d.com']);
    assert.deepEqual(merged.phones, ['1', '2']);
    assert.equal(merged.socialLinks.length, 1);
  });
});

describe('extractContactInfoFromHtml', () => {
  it('finds emails in lowercase', () => {
    const info = extractContactInfoFromHtml('<p>Reach TEAM@Example.COM</p>', 'https://x.com');
    assert.ok(info.emails.includes('team@example.com'));
  });
});

describe('decodeEntities in extracted copy', () => {
  it('decodes named entities and literal \\u2019 escapes', () => {
    const html = `<main><h1>IT&rsquo;S GREAT</h1><p>Sign&nbsp;&mdash; here</p><p>DON\\u2019T STOP</p></main>`;
    const bp = extractBlueprintFromHtml(html, 'https://example.com');
    assert.match(bp.headings[0].text, /IT’S GREAT/);
    assert.match(bp.pages[0].bodyText, /—/);
    assert.match(bp.pages[0].bodyText, /DON’T STOP/);
  });
});

describe('social profile link filter', () => {
  it('keeps Instagram profiles but drops post/reel/tv URLs', () => {
    assert.ok(isSocialProfileLink(new URL('https://www.instagram.com/applecartco/')));
    assert.ok(!isSocialProfileLink(new URL('https://www.instagram.com/p/DZNe_aWuHRi/')));
    assert.ok(!isSocialProfileLink(new URL('https://www.instagram.com/reel/abc/')));
  });
});

describe('normalizeImageSrc', () => {
  it('dedupes equivalent image URLs by stripping hash', () => {
    const a = normalizeImageSrc('https://cdn.example.com/logo.png?v=1#x');
    const b = normalizeImageSrc('https://cdn.example.com/logo.png?v=1');
    assert.equal(a, b);
  });
});

describe('analyzeSiteUrl redirect handling', () => {
  it('adopts final cross-domain origin for sub-page discovery and blueprint.url', async () => {
    const startUrl = 'https://example.com/site-clone-redirect-test';
    const targetOrigin = 'https://example.org';
    const mockFetch: SiteCloneFetchImpl = async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url === startUrl) {
        return new Response('', {
          status: 301,
          headers: { Location: `${targetOrigin}/` },
        });
      }
      if (url === `${targetOrigin}/` || url === targetOrigin) {
        return new Response(
          `<!DOCTYPE html><html><head><title>Target Home</title></head><body>
            <nav><a href="/about">About</a><a href="/services">Services</a></nav>
          </body></html>`,
          { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }
        );
      }
      if (url === `${targetOrigin}/about`) {
        return new Response('<!DOCTYPE html><html><head><title>About</title></head><body><main>About us</main></body></html>', {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        });
      }
      if (url === `${targetOrigin}/services`) {
        return new Response('<!DOCTYPE html><html><head><title>Services</title></head><body><main>Services</main></body></html>', {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        });
      }
      if (url === `${targetOrigin}/sitemap.xml`) {
        return new Response(
          `<?xml version="1.0"?><urlset><url><loc>${targetOrigin}/contact</loc></url></urlset>`,
          { status: 200, headers: { 'content-type': 'application/xml' } }
        );
      }
      if (url === `${targetOrigin}/contact`) {
        return new Response('<!DOCTYPE html><html><head><title>Contact</title></head><body><main>Contact</main></body></html>', {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        });
      }
      return new Response('not found', { status: 404 });
    };

    const { blueprint } = await analyzeSiteUrl(startUrl, { fetchImpl: mockFetch });
    assert.equal(blueprint.url, `${targetOrigin}/`);
    assert.ok(blueprint.pages.length >= 3, `expected multiple pages, got ${blueprint.pages.length}`);
    assert.ok(
      blueprint.pages.every((p) => p.url.startsWith(targetOrigin)),
      'sub-pages should use resolved origin'
    );
    const paths = blueprint.pages.map((p) => p.path);
    assert.ok(paths.includes('/about'));
    assert.ok(paths.includes('/services'));
  });

  it('blocks redirects to private IPs via SSRF validation', async () => {
    const mockFetch: SiteCloneFetchImpl = async () =>
      new Response('', {
        status: 302,
        headers: { Location: 'http://127.0.0.1/secret' },
      });

    await assert.rejects(
      () => analyzeSiteUrl('https://example.com/ssrf-redirect-test', { fetchImpl: mockFetch }),
      (err: Error) => {
        assert.ok(err instanceof SiteCloneFetchError);
        assert.match(err.message, /private|reserved|127/i);
        return true;
      }
    );
  });

  it('resolveRedirectTarget resolves relative locations', () => {
    assert.equal(
      resolveRedirectTarget('https://a.com/foo/bar', '/baz'),
      'https://a.com/baz'
    );
  });
});

describe('extractBlueprintFromHtml images', () => {
  it('deduplicates repeated image src on a page', () => {
    const html = `<main><img src="/logo.png" alt="a"><img src="/logo.png" alt="b"></main>`;
    const bp = extractBlueprintFromHtml(html, 'https://example.com');
    assert.equal(bp.pages[0].images.length, 1);
  });
});

describe('SiteCloneFetchError and SiteCloneValidationError names', () => {
  it('SiteCloneValidationError has correct name', () => {
    const e = new SiteCloneValidationError('test');
    assert.equal(e.name, 'SiteCloneValidationError');
    assert.ok(e instanceof SiteCloneValidationError);
    assert.ok(e instanceof Error);
  });

  it('SiteCloneFetchError has correct name', () => {
    const e = new SiteCloneFetchError('test');
    assert.equal(e.name, 'SiteCloneFetchError');
    assert.ok(e instanceof SiteCloneFetchError);
    assert.ok(e instanceof Error);
  });
});
