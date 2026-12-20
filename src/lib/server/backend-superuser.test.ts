import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { requestHasBackendSuperuser } from './backend-superuser';

describe('requestHasBackendSuperuser', () => {
  it('rejects when no bearer token', async () => {
    const req = new Request('http://localhost/api/onboarding/progress', { method: 'DELETE' });
    const allowed = await requestHasBackendSuperuser(req);
    assert.equal(allowed, false);
  });
});