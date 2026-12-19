import assert from 'node:assert/strict';
import { describe, it, beforeEach, afterEach } from 'node:test';
import { authenticateOnboardingOwner } from './onboarding-auth';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import {
  MOCK_SUPERUSER_EMAIL,
  mockBackend,
  mockSuperuserMemberCompany,
} from './mock-backend';
import { serverGetCompany, serverLaunchTenantCompany } from './backend-server';

describe('authenticateOnboardingOwner superuser tenant launch', () => {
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

  it('always launches a new tenant even when login returns a member company', async () => {
    const auth = await authenticateOnboardingOwner({
      ...emptyOnboardingState(),
      email: MOCK_SUPERUSER_EMAIL,
      password: 'SuperPass1!',
      companyName: 'Superuser Bakery',
      contactEmail: 'hello@super.test',
    });
    assert.equal(auth.accessToken, 'mock-superuser');
    assert.notEqual(auth.companyId, mockSuperuserMemberCompany.id);
    assert.equal(auth.company.name, 'Superuser Bakery');
    assert.equal(auth.resumed, false);

    const member = await serverGetCompany(auth.accessToken, mockSuperuserMemberCompany.id);
    assert.equal(member.name, mockSuperuserMemberCompany.name);
  });

  it('resumes when onboarding state already has launched company tokens', async () => {
    const first = await authenticateOnboardingOwner({
      ...emptyOnboardingState(),
      email: MOCK_SUPERUSER_EMAIL,
      password: 'SuperPass1!',
      companyName: 'Superuser Bakery',
    });
    const again = await authenticateOnboardingOwner({
      ...emptyOnboardingState(),
      email: MOCK_SUPERUSER_EMAIL,
      password: 'SuperPass1!',
      companyName: 'Superuser Bakery',
      accessToken: first.accessToken,
      backendCompanyId: first.companyId,
    });
    assert.equal(again.accessToken, first.accessToken);
    assert.equal(again.companyId, first.companyId);
    assert.equal(again.resumed, true);
  });

  it('launch endpoint rejects missing site-builder secret', async () => {
    delete process.env.SITE_BUILDER_REGISTRATION_SECRET;
    await assert.rejects(
      () =>
        serverLaunchTenantCompany('mock-superuser', {
          companyName: 'X',
          companyEmail: 'x@test.com',
        }),
      (err: unknown) => {
        assert.ok(err && typeof err === 'object' && 'status' in err);
        assert.equal((err as { status?: number }).status, 403);
        return true;
      }
    );
  });
});