import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SitemapBuildError, sitemapFailurePlainBody } from './sitemap-entries';

describe('sitemapFailurePlainBody', () => {
  const prev = process.env.SHOW_DEBUG_ERRORS;

  it('returns message only when debug detail matches message', () => {
    process.env.SHOW_DEBUG_ERRORS = 'true';
    const err = new SitemapBuildError('Backend returned 500 for /news/articles/.', 'Backend returned 500 for /news/articles/.');
    assert.equal(sitemapFailurePlainBody(err), 'Backend returned 500 for /news/articles/.');
  });

  it('appends distinct debug detail when enabled', () => {
    process.env.SHOW_DEBUG_ERRORS = 'true';
    const err = new SitemapBuildError('Could not load products.', 'cause: network');
    assert.equal(sitemapFailurePlainBody(err), 'Could not load products.\ncause: network');
    if (prev === undefined) delete process.env.SHOW_DEBUG_ERRORS;
    else process.env.SHOW_DEBUG_ERRORS = prev;
  });
});