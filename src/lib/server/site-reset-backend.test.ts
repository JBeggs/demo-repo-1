import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { getSiteResetTask, requestSiteResetTask } from './site-reset-tasks';

describe('site reset backend errors', () => {
  const prevMock = process.env.NEXT_PUBLIC_MOCK_API;
  const prevApi = process.env.NEXT_PUBLIC_API_URL;

  const prevServerMock = process.env.MOCK_API;

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_MOCK_API;
    delete process.env.MOCK_API;
    process.env.NEXT_PUBLIC_API_URL = 'https://api.test';
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_MOCK_API = prevMock;
    process.env.MOCK_API = prevServerMock;
    process.env.NEXT_PUBLIC_API_URL = prevApi;
  });

  it('requestSiteResetTask forwards admin task failure', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/v1/admin/tasks/request/')) {
        return new Response(JSON.stringify({ error: 'site_reset not allowed' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      throw new Error(`unexpected fetch ${url}`);
    }) as typeof fetch;

    const res = await requestSiteResetTask({
      accessToken: 't',
      companyId: 'c',
      removeProducts: false,
    });
    globalThis.fetch = originalFetch;

    assert.equal(res.ok, false);
    if (res.ok) throw new Error('expected failure');
    assert.equal(res.status, 403);
    assert.equal(
      res.error,
      'Backend returned 403 for /v1/admin/tasks/request/: site_reset not allowed'
    );
  });

  it('getSiteResetTask surfaces owner lookup failure', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/v1/admin/tasks/owner/')) {
        return new Response(JSON.stringify({ detail: 'Unauthorized' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      throw new Error(`unexpected fetch ${url}`);
    }) as typeof fetch;

    const res = await getSiteResetTask('t', 'c');
    globalThis.fetch = originalFetch;

    assert.equal(res.ok, false);
    if (res.ok) throw new Error('expected failure');
    assert.equal(res.status, 401);
    assert.equal(
      res.error,
      'Backend returned 401 for /v1/admin/tasks/owner/?kind=site_reset: Unauthorized'
    );
  });
});