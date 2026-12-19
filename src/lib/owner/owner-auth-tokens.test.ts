import assert from 'node:assert/strict';
import { describe, it, beforeEach } from 'node:test';
import {
  persistOwnerAuthTokens,
  readLegacyAuthTokens,
  readOwnerApiCredentials,
  readOwnerRefreshTokens,
} from './owner-auth-tokens';
import { saveOwnerLaunchSession } from '@/lib/onboarding/onboarding-owner-launch-session';
import { getCustomerTokens } from '@/lib/customer-auth/storage';

function ensureBrowserStorage(): void {
  if (typeof globalThis.localStorage === 'undefined') {
    const store = new Map<string, string>();
    globalThis.localStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => store.clear(),
      key: () => null,
      length: 0,
    } as Storage;
  }
  if (typeof globalThis.sessionStorage === 'undefined') {
    const store = new Map<string, string>();
    globalThis.sessionStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => store.clear(),
      key: () => null,
      length: 0,
    } as Storage;
  }
}

describe('owner auth tokens', () => {
  beforeEach(() => {
    ensureBrowserStorage();
    (globalThis as { window?: typeof globalThis }).window = globalThis;
    localStorage.clear();
    sessionStorage.clear();
  });

  it('writes refreshed tokens to customer and legacy storage', () => {
    localStorage.setItem(
      'store_customer_tokens',
      JSON.stringify({ access: 'old-access', refresh: 'old-refresh' })
    );
    localStorage.setItem(
      'store_customer_session',
      JSON.stringify({
        access: 'old-access',
        refresh: 'old-refresh',
        companyId: 'co-1',
        companySlug: 'demo',
        profile: {
          email: 'a@b.c',
          firstName: 'A',
          lastName: 'B',
          phone: '',
          isStoreOwner: true,
          canManageSite: true,
        },
      })
    );

    persistOwnerAuthTokens({ access: 'new-access', refresh: 'new-refresh' });

    const customer = getCustomerTokens();
    assert.equal(customer?.access, 'new-access');
    assert.equal(customer?.refresh, 'new-refresh');
    assert.equal(readLegacyAuthTokens()?.access, 'new-access');
    assert.equal(readOwnerRefreshTokens()?.access, 'new-access');
  });

  it('uses onboarding launch session when legacy keys are empty', () => {
    saveOwnerLaunchSession({
      email: 'owner@test.com',
      accessToken: 'launch-access',
      refreshToken: 'launch-refresh',
      backendCompanyId: 'company-from-launch',
    });
    const creds = readOwnerApiCredentials();
    assert.equal(creds.access, 'launch-access');
    assert.equal(creds.companyId, 'company-from-launch');
    const refresh = readOwnerRefreshTokens();
    assert.equal(refresh?.access, 'launch-access');
    assert.equal(refresh?.refresh, 'launch-refresh');
  });
});