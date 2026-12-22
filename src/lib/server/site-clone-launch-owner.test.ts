import assert from 'node:assert/strict';
import test from 'node:test';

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

test('resolveSiteCloneLaunchOwner rejects unauthenticated first-setup launch', async () => {
  process.env.MOCK_API = 'true';
  const { resolveSiteCloneLaunchOwner } = await import('./site-clone-launch-owner');
  await assert.rejects(
    () =>
      resolveSiteCloneLaunchOwner(
        new Request('http://localhost/api/site-clone/launch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ blueprint: minimalBlueprint() }),
        })
      ),
    (err: unknown) => {
      assert.ok(err instanceof Error);
      assert.match(err.message, /Owner authentication required|Authentication required/);
      return true;
    }
  );
});

test('resolveSiteCloneLaunchOwner accepts verified Bearer + X-Company-Id on first setup', async () => {
  process.env.MOCK_API = 'true';
  const { resolveSiteCloneLaunchOwner } = await import('./site-clone-launch-owner');
  const owner = await resolveSiteCloneLaunchOwner(
    new Request('http://localhost/api/site-clone/launch', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer mock-access',
        'X-Company-Id': MOCK_COMPANY_ID,
      },
    })
  );
  assert.ok(owner);
  assert.equal(owner.companyId, MOCK_COMPANY_ID);
  assert.equal(owner.accessToken, 'mock-access');
  assert.equal(owner.company.id, MOCK_COMPANY_ID);
});