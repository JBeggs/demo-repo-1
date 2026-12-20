import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePlatformChangeRequestAccess } from './platform-admin-auth';

const allowlist = ['jody@3pillars.co.za'];

test('visitor (no session) is not allowed', () => {
  const d = evaluatePlatformChangeRequestAccess({
    featureEnabled: true,
    adminEmails: allowlist,
    session: null,
  });
  assert.equal(d.allowed, false);
  if (!d.allowed) assert.equal(d.reason, 'unauthenticated');
});

test('owner session is not allowed', () => {
  const d = evaluatePlatformChangeRequestAccess({
    featureEnabled: true,
    adminEmails: allowlist,
    session: {
      email: 'owner@example.com',
      profileRole: 'business_owner',
      isStaff: false,
    },
  });
  assert.equal(d.allowed, false);
  if (!d.allowed) assert.equal(d.reason, 'forbidden');
});

test('platform staff not in ADMIN_EMAILS is not allowed', () => {
  const d = evaluatePlatformChangeRequestAccess({
    featureEnabled: true,
    adminEmails: allowlist,
    session: {
      email: 'other-admin@example.com',
      profileRole: 'admin',
      isStaff: true,
    },
  });
  assert.equal(d.allowed, false);
  if (!d.allowed) assert.equal(d.reason, 'forbidden');
});

test('platform staff in ADMIN_EMAILS is allowed', () => {
  const d = evaluatePlatformChangeRequestAccess({
    featureEnabled: true,
    adminEmails: allowlist,
    session: {
      email: 'Jody@3pillars.co.za',
      profileRole: 'admin',
      isStaff: true,
    },
  });
  assert.equal(d.allowed, true);
  if (d.allowed) assert.equal(d.session.email, 'Jody@3pillars.co.za');
});

test('empty ADMIN_EMAILS disables feature for everyone', () => {
  const d = evaluatePlatformChangeRequestAccess({
    featureEnabled: false,
    adminEmails: [],
    session: {
      email: 'jody@3pillars.co.za',
      profileRole: 'admin',
      isStaff: true,
    },
  });
  assert.equal(d.allowed, false);
  if (!d.allowed) assert.equal(d.reason, 'disabled');
});