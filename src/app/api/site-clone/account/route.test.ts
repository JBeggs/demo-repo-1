import assert from 'node:assert/strict';
import test from 'node:test';

test('POST /api/site-clone/account validates required fields', async () => {
  process.env.MOCK_API = 'true';
  process.env.SITE_BUILDER_REGISTRATION_SECRET = 'test-secret';
  const { POST } = await import('./route');
  const res = await POST(
    new Request('http://localhost/api/site-clone/account', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'clone@example.com' }),
    })
  );
  assert.equal(res.status, 400);
  const data = (await res.json()) as { error?: string };
  assert.match(data.error ?? '', /password/i);
});

test('POST /api/site-clone/account creates owner session on first setup (mock)', async () => {
  process.env.MOCK_API = 'true';
  process.env.SITE_BUILDER_REGISTRATION_SECRET = 'test-secret';
  const email = `clone-owner-${Date.now()}@example.com`;
  const { POST } = await import('./route');
  const res = await POST(
    new Request('http://localhost/api/site-clone/account', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        password: 'secure-pass-123',
        companyName: 'Clone Test Co',
        contactEmail: email,
        firstName: 'Pat',
        lastName: 'Lee',
      }),
    })
  );
  if (res.status !== 200) {
    assert.fail(`expected 200, got ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as {
    accessToken?: string;
    companyId?: string;
    email?: string;
  };
  assert.equal(data.email, email);
  assert.equal(data.accessToken, 'mock-access');
  assert.ok(data.companyId);
});