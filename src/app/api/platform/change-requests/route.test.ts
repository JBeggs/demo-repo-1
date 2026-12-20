import test from 'node:test';
import assert from 'node:assert/strict';

process.env.MOCK_API = 'true';
process.env.ADMIN_EMAILS = 'jody@3pillars.co.za';

test('GET returns 404 for visitor without session', async () => {
  const prev = process.env.ADMIN_EMAILS;
  process.env.ADMIN_EMAILS = 'jody@3pillars.co.za';
  const { GET } = await import('./route');
  const res = await GET(new Request('http://localhost/api/platform/change-requests'));
  assert.equal(res.status, 404);
  process.env.ADMIN_EMAILS = prev;
});

test('GET returns 404 for business owner session', async () => {
  const { GET } = await import('./route');
  const res = await GET(
    new Request('http://localhost/api/platform/change-requests', {
      headers: { Authorization: 'Bearer mock-access' },
    })
  );
  assert.equal(res.status, 404);
});

test('GET returns 404 for platform staff not in ADMIN_EMAILS', async () => {
  const { GET } = await import('./route');
  const res = await GET(
    new Request('http://localhost/api/platform/change-requests', {
      headers: {
        Authorization: 'Bearer mock-platform-staff',
        'X-Test-User-Email': 'stranger@example.com',
      },
    })
  );
  assert.equal(res.status, 404);
});

test('GET returns 200 for platform staff in ADMIN_EMAILS', async () => {
  process.env.ADMIN_EMAILS = 'jody@3pillars.co.za';
  const { GET } = await import('./route');
  const res = await GET(
    new Request('http://localhost/api/platform/change-requests', {
      headers: {
        Authorization: 'Bearer mock-platform-staff',
        'X-Test-User-Email': 'jody@3pillars.co.za',
      },
    })
  );
  if (res.status !== 200) {
    assert.fail(`expected 200, got ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as { requests: unknown[] };
  assert.ok(Array.isArray(data.requests));
});