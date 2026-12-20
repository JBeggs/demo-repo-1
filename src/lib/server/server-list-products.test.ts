import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeApiList } from './normalize-api-list';

/** Mirrors 3pillars owner GET /v1/products/ list envelopes. */
describe('serverListProducts list envelope parsing', () => {
  it('reads success + data array + pagination (Happy Hen shape)', () => {
    const body = {
      success: true,
      data: [
        { id: 'p1', slug: 'egg', name: 'Eggs' },
        { id: 'p2', slug: 'hen', name: 'Hen' },
      ],
      pagination: { total: 10, page: 1, page_size: 20 },
    };
    const rows = normalizeApiList<{ id: string }>(body);
    assert.equal(rows.length, 2);
    assert.equal(rows[0]?.id, 'p1');
  });

  it('reads nested data.results pagination envelope', () => {
    const body = {
      success: true,
      data: {
        results: [{ id: 'x', slug: 'x', name: 'X' }],
        count: 1,
      },
    };
    assert.equal(normalizeApiList(body).length, 1);
  });

  it('reads DRF results-only envelope after partial unwrap', () => {
    const body = { count: 10, results: [{ id: 'a' }, { id: 'b' }] };
    assert.equal(normalizeApiList<{ id: string }>(body).length, 2);
  });
});