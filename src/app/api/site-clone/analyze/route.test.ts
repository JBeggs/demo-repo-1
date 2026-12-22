import assert from 'node:assert/strict';
import test from 'node:test';

test('POST /api/site-clone/analyze requires url', async () => {
  const { POST } = await import('./route');
  const res = await POST(
    new Request('http://localhost/api/site-clone/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })
  );
  assert.equal(res.status, 400);
});

test('/api/site-clone/analyze sets maxDuration for multi-page crawl', async () => {
  const route = await import('./route');
  assert.equal(route.maxDuration, 60);
});