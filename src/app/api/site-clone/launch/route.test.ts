import assert from 'node:assert/strict';
import test from 'node:test';
import { buildClonePrompt } from '@/lib/server/site-clone-launch-prompt';

const MOCK_COMPANY_ID = '00000000-0000-4000-8000-000000000101';

function minimalBlueprint() {
  return {
    url: 'https://example.com',
    title: 'Example',
    metaDescription: '',
    navItems: [] as string[],
    headings: [] as { level: 1 | 2 | 3; text: string }[],
    colorHints: [] as string[],
    fontFamilies: [] as string[],
    layoutHints: [] as string[],
    pages: [
      {
        url: 'https://example.com',
        path: '/',
        title: 'Example',
        metaDescription: '',
        headings: [] as { level: 1 | 2 | 3; text: string }[],
        bodyText: '',
        images: [] as { src: string; alt: string }[],
      },
    ],
    contactInfo: { emails: [] as string[], phones: [] as string[], socialLinks: [] as string[] },
    crawlErrors: [] as { url: string; message: string }[],
  };
}

test('POST /api/site-clone/launch returns 401 without owner headers (first setup)', async () => {
  process.env.MOCK_API = 'true';
  delete process.env.CURSOR_API_KEY;
  const { POST } = await import('./route');
  const res = await POST(
    new Request('http://localhost/api/site-clone/launch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ blueprint: minimalBlueprint() }),
    })
  );
  assert.equal(res.status, 401);
  const data = (await res.json()) as { error?: string };
  assert.match(data.error ?? '', /Owner authentication required/i);
});

test('POST /api/site-clone/launch passes first-setup auth and surfaces missing Cursor env', async () => {
  process.env.MOCK_API = 'true';
  delete process.env.CURSOR_API_KEY;
  delete process.env.CURSOR_BRAND_REPO_URL;
  delete process.env.GITHUB_REPO;
  const { POST } = await import('./route');
  const res = await POST(
    new Request('http://localhost/api/site-clone/launch', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer mock-access',
        'X-Company-Id': MOCK_COMPANY_ID,
      },
      body: JSON.stringify({ blueprint: minimalBlueprint() }),
    })
  );
  assert.notEqual(res.status, 401);
  assert.equal(res.status, 503);
  const data = (await res.json()) as { error?: string; code?: string };
  assert.equal(data.code, 'cursor_env_missing');
  assert.match(data.error ?? '', /CURSOR_API_KEY/);
});

test('buildClonePrompt wires verified companyId and companySlug into the Cursor clone agent brief', () => {
  const prompt = buildClonePrompt(
    minimalBlueprint(),
    'Use onboarding colours.',
    'verified-co-id-99',
    'riverside-bakery'
  );
  assert.match(prompt, /Company ID: verified-co-id-99/);
  assert.match(prompt, /Company slug: riverside-bakery/);
  assert.match(prompt, /"companyId": "verified-co-id-99"/);
  assert.match(prompt, /"companySlug": "riverside-bakery"/);
});