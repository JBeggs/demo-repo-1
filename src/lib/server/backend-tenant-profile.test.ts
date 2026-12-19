import assert from 'node:assert/strict';
import { describe, it, beforeEach, afterEach } from 'node:test';
import {
  BACKEND_COMPANY_CURRENT_PATH,
  BACKEND_CUSTOMER_ME_PATH,
  API_BASE_URL,
} from './backend-http';
import { resolveBackendStoreManagementAccess } from './backend-tenant-profile';

const BACKEND_AUTH_USER_PATH = '/auth/user/';

describe('resolveBackendStoreManagementAccess', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = async (input: RequestInfo | URL, _init?: RequestInit) => {
      const url = String(input);
      if (url === `${API_BASE_URL}${BACKEND_CUSTOMER_ME_PATH}`) {
        return new Response('{"detail":"Forbidden"}', { status: 403 });
      }
      if (url === `${API_BASE_URL}${BACKEND_AUTH_USER_PATH}`) {
        return new Response('<!doctype html><title>Not Found</title>', { status: 404 });
      }
      if (url === `${API_BASE_URL}${BACKEND_COMPANY_CURRENT_PATH}`) {
        return new Response(
          JSON.stringify({
            email: 'owner@example.com',
            is_owner: true,
            user: { email: 'owner@example.com', is_superuser: false, is_staff: false },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response('<!doctype html><title>Not Found</title>', { status: 404 });
    };
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('uses customers/me and companies/current, never /auth/user/', async () => {
    const result = await resolveBackendStoreManagementAccess(
      'token',
      '00000000-0000-4000-8000-000000000101',
      'demo'
    );
    assert.equal(result.status, 'ok');
    if (result.status === 'ok') {
      assert.equal(result.canManage, true);
      assert.equal(result.email, 'owner@example.com');
    }
  });

  it('returns 404 message without HTML for unknown routes', async () => {
    globalThis.fetch = async () =>
      new Response('<!doctype html><title>Not Found</title>', { status: 404 });
    await assert.rejects(
      () =>
        resolveBackendStoreManagementAccess('token', 'company', 'slug'),
      /Backend returned 404 for/
    );
  });
});