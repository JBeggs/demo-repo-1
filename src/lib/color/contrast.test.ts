import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { contrastPassesAaBody, contrastRatio } from './contrast';

describe('colour contrast', () => {
  it('black on white passes body text', () => {
    assert.ok(contrastPassesAaBody('#000000', '#FFFFFF'));
  });

  it('low contrast pair fails body text', () => {
    assert.equal(contrastPassesAaBody('#CCCCCC', '#FFFFFF'), false);
    const ratio = contrastRatio('#CCCCCC', '#FFFFFF');
    assert.ok(ratio && ratio < 4.5);
  });
});