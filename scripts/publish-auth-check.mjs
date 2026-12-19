/**
 * Lightweight checks for publish auth helpers (no live API).
 */
import assert from 'node:assert/strict';

function unwrapApiData(payload) {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return payload.data;
  }
  return payload;
}

function companyMeMatchesRequest(meCompanyId, requestedCompanyId) {
  return meCompanyId === requestedCompanyId;
}

function patchProbeIndicatesManagePermission(status) {
  if (status === 403 || status === 404) return false;
  if (status === 200 || status === 400) return true;
  return false;
}

assert.deepEqual(unwrapApiData({ success: true, data: { id: 'a' } }), { id: 'a' });
assert.deepEqual(unwrapApiData({ id: 'b' }), { id: 'b' });
assert.equal(companyMeMatchesRequest('x', 'x'), true);
assert.equal(companyMeMatchesRequest('x', 'y'), false);
assert.equal(patchProbeIndicatesManagePermission(200), true);
assert.equal(patchProbeIndicatesManagePermission(400), true);
assert.equal(patchProbeIndicatesManagePermission(403), false);
assert.equal(patchProbeIndicatesManagePermission(401), false);

console.log('publish-auth-check: ok');