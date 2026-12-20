import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseZarPriceInput } from './parse-zar-price';

describe('parseZarPriceInput', () => {
  it('parses comma decimal and R prefix', () => {
    assert.deepEqual(parseZarPriceInput('R65,50'), { ok: true, value: '65.50' });
  });
  it('parses space thousands', () => {
    assert.deepEqual(parseZarPriceInput('R1 250'), { ok: true, value: '1250' });
    assert.deepEqual(parseZarPriceInput('1 250,50'), { ok: true, value: '1250.50' });
  });
  it('parses dot decimal', () => {
    assert.deepEqual(parseZarPriceInput('99.99'), { ok: true, value: '99.99' });
  });
  it('rejects ambiguous comma thousands without clear cents', () => {
    assert.equal(parseZarPriceInput('1,250').ok, false);
  });
  it('rejects truncated comma-only cents mismatch', () => {
    assert.equal(parseZarPriceInput('65,5').ok, false);
  });
});