import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readOwnerFetchJson } from './owner-api-response';

describe('readOwnerFetchJson', () => {
  it('reads success JSON without consuming the body twice', async () => {
    const res = new Response(JSON.stringify({ brandColor: '#112233', layout: 'modern' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
    const parsed = await readOwnerFetchJson<{ brandColor: string; layout: string }>(
      res,
      '/api/owner/editor/'
    );
    assert.equal(parsed.ok, true);
    if (!parsed.ok) throw new Error(parsed.error);
    assert.equal(parsed.data.brandColor, '#112233');
    assert.equal(parsed.data.layout, 'modern');
  });

  it('returns structured error when response is not ok', async () => {
    const res = new Response(JSON.stringify({ error: 'Backend returned 403 for /x/.' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
    const parsed = await readOwnerFetchJson(res, '/api/owner/editor/');
    assert.equal(parsed.ok, false);
    if (parsed.ok) throw new Error('expected failure');
    assert.equal(parsed.status, 403);
    assert.equal(parsed.error, 'Backend returned 403 for /x/.');
  });

  it('shows the server sentence for a failed assistant call instead of the generic status line', async () => {
    const sentence =
      "The assistant's proposed changes were incomplete, so nothing was changed. Problems: it left out the summary of the change.";
    const res = new Response(JSON.stringify({ error: sentence, code: 'assistant_invalid_output' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
    const parsed = await readOwnerFetchJson(res, '/api/owner/assistant/');
    assert.equal(parsed.ok, false);
    if (parsed.ok) throw new Error('expected failure');
    assert.equal(parsed.error, sentence);
  });

  it('falls back to the generic status line only when the body has no error text', async () => {
    const res = new Response('not json', { status: 502 });
    const parsed = await readOwnerFetchJson(res, '/api/owner/assistant/');
    assert.equal(parsed.ok, false);
    if (parsed.ok) throw new Error('expected failure');
    assert.equal(parsed.error, 'Backend returned 502 for /api/owner/assistant/.');
  });
});
