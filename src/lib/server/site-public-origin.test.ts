import assert from 'node:assert/strict';
import { describe, it, afterEach } from 'node:test';
import { sitePublicOriginFromRequest } from './site-public-origin';

describe('sitePublicOriginFromRequest', () => {
  const prev = process.env.NEXT_PUBLIC_SITE_URL;

  afterEach(() => {
    if (prev === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = prev;
  });

  it('uses forwarded host and proto from the request', () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    const req = new Request('https://ignored/api/owner/plan-checkout', {
      headers: {
        'x-forwarded-host': 'site-builder-testing.vercel.app',
        'x-forwarded-proto': 'https',
      },
    });
    assert.equal(
      sitePublicOriginFromRequest(req),
      'https://site-builder-testing.vercel.app'
    );
  });

  it('falls back to NEXT_PUBLIC_SITE_URL when host is missing', () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'https://demo.example.com/';
    const req = new Request('http://internal/');
    assert.equal(sitePublicOriginFromRequest(req), 'https://demo.example.com');
  });
});