import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import { authenticateOnboardingOwner } from './onboarding-auth';

describe('authenticateOnboardingOwner launch flow', () => {
  afterEach(() => {
    delete process.env.MOCK_API;
    delete process.env.SITE_BUILDER_REGISTRATION_SECRET;
    delete process.env.MOCK_AUTH_SCENARIO;
  });

  it('registers when email is available and returns tokens with site-builder secret', async () => {
    process.env.MOCK_API = 'true';
    process.env.SITE_BUILDER_REGISTRATION_SECRET = 'test-secret';
    const email = `fresh-${Date.now()}@example.com`;
    const auth = await authenticateOnboardingOwner({
      ...emptyOnboardingState(),
      email,
      password: 'Secret123!',
      companyName: 'Test Co',
    });
    assert.ok(auth.accessToken);
    assert.ok(auth.companyId);
    assert.equal(auth.resumed, false);
  });

  it('logs in when email already exists (partial launch retry)', async () => {
    process.env.MOCK_API = 'true';
    process.env.SITE_BUILDER_REGISTRATION_SECRET = 'test-secret';
    const email = `partial-${Date.now()}@example.com`;
    await authenticateOnboardingOwner({
      ...emptyOnboardingState(),
      email,
      password: 'Secret123!',
      companyName: 'Test Co',
    });
    const again = await authenticateOnboardingOwner({
      ...emptyOnboardingState(),
      email,
      password: 'Secret123!',
      companyName: 'Test Co',
    });
    assert.ok(again.accessToken);
    assert.equal(again.resumed, true);
  });
});