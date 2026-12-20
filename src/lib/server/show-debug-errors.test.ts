import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { showDebugErrorsEnabled } from './show-debug-errors';

describe('showDebugErrorsEnabled', () => {
  afterEach(() => {
    delete process.env.SHOW_DEBUG_ERRORS;
  });

  it('is false by default', () => {
    assert.equal(showDebugErrorsEnabled(), false);
  });

  it('is true when SHOW_DEBUG_ERRORS is true or 1', () => {
    process.env.SHOW_DEBUG_ERRORS = 'true';
    assert.equal(showDebugErrorsEnabled(), true);
    process.env.SHOW_DEBUG_ERRORS = '1';
    assert.equal(showDebugErrorsEnabled(), true);
  });
});