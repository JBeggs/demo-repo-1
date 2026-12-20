import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AuthTokens } from '@/lib/types';
import { createOwnerFetch, OwnerSessionExpiredError } from './owner-fetch';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('ownerFetch', () => {
  it('refreshes once on 401 and replays the original request', async () => {
    let refreshCalls = 0;
    let ownerCalls = 0;
    let tokens: AuthTokens = { access: 'expired', refresh: 'refresh-1' };

    const fetchImpl = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = String(input);
      if (url.includes('/auth/refresh/')) {
        refreshCalls += 1;
        return jsonResponse(200, { access: 'fresh', refresh: 'refresh-2' });
      }
      if (url === '/api/owner/overview') {
        ownerCalls += 1;
        const auth = (init?.headers as Record<string, string>)?.Authorization;
        if (auth === 'Bearer expired' && ownerCalls === 1) {
          return jsonResponse(401, { error: 'Unauthorized' });
        }
        if (auth === 'Bearer fresh') {
          return jsonResponse(200, { ok: true });
        }
      }
      return jsonResponse(500, { error: 'unexpected' });
    };

    const { ownerFetch } = createOwnerFetch({
      fetchImpl,
      readRefreshTokens: () => tokens,
      readCredentials: () => ({ access: tokens.access, companyId: 'co-1' }),
      persistTokens: (next) => {
        tokens = next;
      },
      clearSession: () => {},
      notifyExpired: () => {},
      refreshAccessToken: async (refresh, opts) => {
        const { refreshAccessToken } = await import('@/lib/auth/refresh-access-token');
        return refreshAccessToken(refresh, {
          fetchImpl: opts?.fetchImpl,
          apiBaseUrl: 'https://api.test',
        });
      },
      loginHref: '/login?next=%2Fowner',
    });

    const res = await ownerFetch('/api/owner/overview');
    assert.equal(res.status, 200);
    assert.equal(refreshCalls, 1);
    assert.equal(ownerCalls, 2);
    assert.equal(tokens.access, 'fresh');
  });

  it('clears the session when refresh fails', async () => {
    let cleared = false;
    let notified = false;
    const tokens: AuthTokens = { access: 'expired', refresh: 'bad-refresh' };

    const fetchImpl = async (input: RequestInfo | URL): Promise<Response> => {
      const url = String(input);
      if (url.includes('/auth/refresh/')) {
        return jsonResponse(401, { detail: 'bad refresh' });
      }
      if (url === '/api/owner/settings') {
        return jsonResponse(401, { error: 'Unauthorized' });
      }
      return jsonResponse(500, {});
    };

    const { ownerFetch } = createOwnerFetch({
      fetchImpl,
      readRefreshTokens: () => tokens,
      readCredentials: () => ({ access: tokens.access, companyId: 'co-1' }),
      persistTokens: () => {},
      clearSession: () => {
        cleared = true;
      },
      notifyExpired: () => {
        notified = true;
      },
      refreshAccessToken: async (refresh, opts) => {
        const { refreshAccessToken } = await import('@/lib/auth/refresh-access-token');
        return refreshAccessToken(refresh, {
          fetchImpl: opts?.fetchImpl,
          apiBaseUrl: 'https://api.test',
        });
      },
      loginHref: '/login?next=%2Fowner',
    });

    await assert.rejects(() => ownerFetch('/api/owner/settings'), OwnerSessionExpiredError);
    assert.equal(cleared, true);
    assert.equal(notified, true);
  });

  it('shares a single in-flight refresh across parallel 401 responses', async () => {
    let refreshCalls = 0;
    let gate = 0;
    const tokens: AuthTokens = { access: 'expired', refresh: 'refresh-1' };
    let access = tokens.access;

    const fetchImpl = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = String(input);
      if (url.includes('/auth/refresh/')) {
        refreshCalls += 1;
        await new Promise((r) => setTimeout(r, 30));
        access = 'fresh';
        return jsonResponse(200, { access: 'fresh', refresh: 'refresh-2' });
      }
      if (url.startsWith('/api/owner/')) {
        const auth = (init?.headers as Record<string, string>)?.Authorization;
        if (auth === 'Bearer expired') {
          gate += 1;
          return jsonResponse(401, {});
        }
        if (auth === 'Bearer fresh') {
          return jsonResponse(200, { ok: url });
        }
      }
      return jsonResponse(500, {});
    };

    const { ownerFetch } = createOwnerFetch({
      fetchImpl,
      readRefreshTokens: () => ({ access, refresh: tokens.refresh }),
      readCredentials: () => ({ access, companyId: 'co-1' }),
      persistTokens: (next) => {
        access = next.access;
      },
      clearSession: () => {},
      notifyExpired: () => {},
      refreshAccessToken: async (refresh, opts) => {
        const { refreshAccessToken } = await import('@/lib/auth/refresh-access-token');
        return refreshAccessToken(refresh, {
          fetchImpl: opts?.fetchImpl,
          apiBaseUrl: 'https://api.test',
        });
      },
      loginHref: '/login?next=%2Fowner',
    });

    const [a, b] = await Promise.all([
      ownerFetch('/api/owner/overview'),
      ownerFetch('/api/owner/stats'),
    ]);
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);
    assert.equal(refreshCalls, 1);
    assert.equal(gate, 2);
  });
});