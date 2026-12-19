import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatClientApiError } from './api-client-error';

describe('formatClientApiError', () => {
  it('formats ApiError with endpoint path', () => {
    const err = Object.assign(new Error('ignored'), {
      name: 'ApiError',
      status: 401,
      endpoint: '/v1/products/',
    });
    assert.equal(formatClientApiError(err), 'Backend returned 401 for /v1/products/.');
  });

  it('strips HTML bodies', () => {
    const err = new Error('<!doctype html><title>Not Found</title>');
    assert.equal(formatClientApiError(err), 'Backend returned an HTML error page.');
  });
});