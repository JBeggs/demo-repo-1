import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveStorefrontOwnerPageAccess } from './storefront-owner-page-access';

describe('resolveStorefrontOwnerPageAccess', () => {
  it('shows loading while auth hydrates', () => {
    assert.equal(
      resolveStorefrontOwnerPageAccess({
        authLoading: true,
        isAuthenticated: true,
        canManage: true,
      }),
      'loading'
    );
  });

  it('sends signed-out users to sign-in', () => {
    assert.equal(
      resolveStorefrontOwnerPageAccess({
        authLoading: false,
        isAuthenticated: false,
        canManage: false,
      }),
      'sign_in'
    );
  });

  it('blocks signed-in shoppers without redirect loop', () => {
    assert.equal(
      resolveStorefrontOwnerPageAccess({
        authLoading: false,
        isAuthenticated: true,
        canManage: false,
      }),
      'denied'
    );
  });

  it('allows signed-in managers from customer session', () => {
    assert.equal(
      resolveStorefrontOwnerPageAccess({
        authLoading: false,
        isAuthenticated: true,
        canManage: true,
      }),
      'allowed'
    );
  });
});