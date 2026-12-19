import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import {
  paymentPreferenceTaskTitle,
  requestOwnerAdminTask,
} from './admin-task-request';

describe('owner admin task request', () => {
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

  it('mock news_setup succeeds', async () => {
    process.env.NEXT_PUBLIC_MOCK_API = 'true';
    const res = await requestOwnerAdminTask({
      accessToken: 't',
      companyId: 'c',
      kind: 'news_setup',
    });
    assert.equal(res.ok, true);
    assert.equal(res.created, true);
    delete process.env.NEXT_PUBLIC_MOCK_API;
  });

  it('payment preference titles', () => {
    assert.ok(paymentPreferenceTaskTitle('both').includes('Yoco'));
    assert.ok(paymentPreferenceTaskTitle('payfast').includes('PayFast'));
  });

  it('surfaces upstream status and detail on failure', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ detail: 'Unknown task kind' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const res = await requestOwnerAdminTask({
      accessToken: 't',
      companyId: 'c',
      kind: 'site_reset',
    });
    globalThis.fetch = originalFetch;

    assert.equal(res.ok, false);
    if (res.ok) throw new Error('expected failure');
    assert.equal(res.status, 400);
    assert.equal(
      res.error,
      'Backend returned 400 for /v1/admin/tasks/request/: Unknown task kind'
    );
  });
});