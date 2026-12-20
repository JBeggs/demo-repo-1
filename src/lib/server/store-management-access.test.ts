import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveStoreManagementAccess, STORE_MANAGEMENT_PROFILE_PROBE_PATH } from './store-management-access';

describe('store-management-access', () => {
  it('probes customers/me, not /auth/user/', () => {
    assert.equal(STORE_MANAGEMENT_PROFILE_PROBE_PATH, '/v1/customers/me/');
  });

  it('mock superuser token can manage', async () => {
    process.env.MOCK_API = 'true';
    process.env.NEXT_PUBLIC_MOCK_API = 'true';
    const result = await resolveStoreManagementAccess('mock-superuser');
    assert.equal(result.status, 'ok');
    if (result.status === 'ok') assert.equal(result.canManage, true);
    delete process.env.MOCK_API;
    delete process.env.NEXT_PUBLIC_MOCK_API;
  });
});