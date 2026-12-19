import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('register token normalization', () => {
  it('prefers nested tokens.access from 3pillars register payload', async () => {
    const { serverRegister } = await import('./backend-server.ts');
    process.env.MOCK_API = 'true';
    process.env.SITE_BUILDER_REGISTRATION_SECRET = 'x';
    const result = await serverRegister({
      email: `tok-${Date.now()}@example.com`,
      password: 'Secret123!',
      companyName: 'Co',
    });
    assert.equal(result.access, 'mock-access');
    delete process.env.MOCK_API;
    delete process.env.SITE_BUILDER_REGISTRATION_SECRET;
  });
});