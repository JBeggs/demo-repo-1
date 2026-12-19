import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  storefrontLoginCanManageSite,
  storefrontSignInRole,
  type TenantLoginPayload,
} from './storefront-role';

const base: TenantLoginPayload = {
  access: 'a',
  refresh: 'r',
  user: { email: 'u@example.com' },
  company: { id: 'c1', slug: 'shop' },
};

describe('storefrontSignInRole', () => {
  it('treats shoppers as non-managers', () => {
    assert.equal(storefrontSignInRole(base), 'shopper');
    assert.equal(storefrontLoginCanManageSite(base), false);
  });

  it('routes company owners to manager', () => {
    const data = { ...base, user: { ...base.user, is_owner: true } };
    assert.equal(storefrontSignInRole(data), 'manager');
  });

  it('routes staff and superusers to manager', () => {
    assert.equal(
      storefrontSignInRole({ ...base, user: { ...base.user, is_staff: true } }),
      'manager'
    );
    assert.equal(
      storefrontSignInRole({ ...base, user: { ...base.user, is_superuser: true } }),
      'manager'
    );
  });

  it('routes business_owner profile role to manager', () => {
    const data = { ...base, profile: { role: 'business_owner' } };
    assert.equal(storefrontSignInRole(data), 'manager');
  });
});