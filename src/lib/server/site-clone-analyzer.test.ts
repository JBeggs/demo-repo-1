import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  validateCloneUrl,
  extractBlueprintFromHtml,
  SiteCloneValidationError,
  SiteCloneFetchError,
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
