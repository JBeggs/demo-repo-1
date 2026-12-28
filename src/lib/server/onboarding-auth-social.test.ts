import assert from 'node:assert/strict';
import { describe, it, beforeEach, afterEach } from 'node:test';
import { authenticateOnboardingOwner } from './onboarding-auth';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import { mockBackend } from './mock-backend';

describe('authenticateOnboardingOwner social path', () => {
  const prevMock = process.env.MOCK_API;
  const prevPublic = process.env.NEXT_PUBLIC_MOCK_API;
  const prevSecret = process.env.SITE_BUILDER_REGISTRATION_SECRET;

  beforeEach(() => {
    process.env.MOCK_API = 'true';
    process.env.NEXT_PUBLIC_MOCK_API = 'true';
    process.env.SITE_BUILDER_REGISTRATION_SECRET = 'test-secret';
    mockBackend.resetForTests();
  });

  afterEach(() => {
    mockBackend.resetForTests();
    if (prevMock === undefined) delete process.env.MOCK_API;
    else process.env.MOCK_API = prevMock;
    if (prevPublic === undefined) delete process.env.NEXT_PUBLIC_MOCK_API;
    else process.env.NEXT_PUBLIC_MOCK_API = prevPublic;
    if (prevSecret === undefined) delete process.env.SITE_BUILDER_REGISTRATION_SECRET;
    else process.env.SITE_BUILDER_REGISTRATION_SECRET = prevSecret;
  });

  it('registers without password when authMode is social', async () => {
    const auth = await authenticateOnboardingOwner(
      {
        ...emptyOnboardingState(),
        authMode: 'social',
        socialAuthConfirmed: true,
        email: 'social.new@example.com',
        companyName: 'Social Co',
        firstName: 'Sam',
        lastName: 'Social',
      },
      { socialProofToken: 'mock-proof-google-abc' }
    );
    assert.equal(auth.accessToken, 'mock-access');
    assert.equal(auth.resumed, false);
  });

  it('rejects social launch when proof cookie is missing', async () => {
    await assert.rejects(
      () =>
        authenticateOnboardingOwner({
          ...emptyOnboardingState(),
          authMode: 'social',
          email: 'social.new@example.com',
          companyName: 'Social Co',
        }),
      (err: unknown) => {
        assert.ok(err && typeof err === 'object' && 'code' in err);
        assert.equal((err as { code?: string }).code, 'social_proof_expired');
        return true;
      }
    );
  });

  it('still requires password for non-social auth', async () => {
    await assert.rejects(
      () =>
        authenticateOnboardingOwner({
          ...emptyOnboardingState(),
          email: 'owner@example.com',
        }),
      (err: unknown) => {
        assert.ok(err && typeof err === 'object' && 'code' in err);
        assert.equal((err as { code?: string }).code, 'authentication_required');
        return true;
      }
    );
  });
});