import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeApiList } from './normalize-api-list';

describe('normalizeApiList', () => {
  it('returns arrays as-is', () => {
    assert.deepEqual(normalizeApiList([{ slug: 'a' }]), [{ slug: 'a' }]);
  });

  it('unwraps results', () => {
    assert.deepEqual(normalizeApiList({ results: [{ slug: 'b' }] }), [{ slug: 'b' }]);
  });

  it('unwraps data array', () => {
    assert.deepEqual(normalizeApiList({ data: [{ slug: 'c' }] }), [{ slug: 'c' }]);
  });

  it('unwraps nested data.results', () => {
    assert.deepEqual(normalizeApiList({ success: true, data: { results: [{ slug: 'd' }] } }), [
      { slug: 'd' },
    ]);
  });

  it('returns [] for garbage', () => {
    assert.deepEqual(normalizeApiList(null), []);
    assert.deepEqual(normalizeApiList({ error: 'fail' }), []);
    assert.deepEqual(normalizeApiList({ data: { items: [] } }), []);
  });
});