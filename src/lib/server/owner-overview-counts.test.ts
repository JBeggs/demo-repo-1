import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeApiList } from './normalize-api-list';

describe('owner overview counts', () => {
  it('published post count ignores draft rows from owner list', () => {
    const articles = normalizeApiList<{ status: string }>({
      success: true,
      data: [
        { status: 'published' },
        { status: 'draft' },
      ],
    });
    const postCount = articles.filter((a) => a.status === 'published').length;
    assert.equal(postCount, 1);
  });

  it('does not treat global anonymous article page as tenant-scoped', () => {
    const globalPage = normalizeApiList<{ company: string }>({
      count: 54,
      results: Array.from({ length: 20 }, (_, i) => ({ company: `other-${i}` })),
    });
    assert.equal(globalPage.length, 20);
  });
});