import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fetchFailureMessage } from './fetch-error-message';

describe('fetchFailureMessage', () => {
  it('includes cause code when present', () => {
    const err = new TypeError('fetch failed', {
      cause: Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' }),
    });
    const msg = fetchFailureMessage(err, 'AI provider fetch failed');
    assert.match(msg, /fetch failed/i);
    assert.match(msg, /ECONNREFUSED/i);
  });
});
