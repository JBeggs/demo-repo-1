import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { userCanManageStorefront } from '@/lib/storefront/storefront-role';

describe('useCanManageStorefront session rules', () => {
  it('treats superuser, staff, and business_owner as managers from login fields', () => {
    assert.equal(
      userCanManageStorefront({ isSuperuser: true, isCompanyOwner: false, profileRole: null }),
      true
    );
    assert.equal(
      userCanManageStorefront({ isStaff: true, isCompanyOwner: false, profileRole: null }),
      true
    );
    assert.equal(
      userCanManageStorefront({
        isCompanyOwner: true,
        profileRole: 'business_owner',
      }),
      true
    );
    assert.equal(
      userCanManageStorefront({
        isCompanyOwner: false,
        profileRole: 'user',
      }),
      false
    );
  });
});