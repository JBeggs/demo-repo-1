import assert from 'node:assert/strict';
import test from 'node:test';

test('owner news assist template route must not reserve AI usage', async () => {
  const source = await import('node:fs/promises').then((fs) =>
    fs.readFile(
      new URL('../../app/api/owner/news/assist/route.ts', import.meta.url),
      'utf8'
    )
  );
  assert.equal(source.includes('reserveOwnerAiEdit'), false);
  assert.equal(source.includes('reserveAiEdit'), false);
  assert.equal(source.includes('backendConsumeAiEdit'), false);
});