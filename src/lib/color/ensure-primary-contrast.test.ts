import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { contrastPassesAaBody } from './contrast';
import { ensurePrimaryContrastForWhiteText } from './ensure-primary-contrast';

describe('ensurePrimaryContrastForWhiteText', () => {
  it('returns passing colour unchanged', () => {
    const { primary, adjusted } = ensurePrimaryContrastForWhiteText('#4F46E5');
    assert.equal(primary, '#4F46E5');
    assert.equal(adjusted, false);
    assert.ok(contrastPassesAaBody('#FFFFFF', primary));
  });

  it('darkens low-contrast custom colours to the nearest passing shade', () => {
    const { primary, adjusted } = ensurePrimaryContrastForWhiteText('#EA580C');
    assert.equal(adjusted, true);
    assert.ok(contrastPassesAaBody('#FFFFFF', primary));
    assert.notEqual(primary, '#EA580C');
  });
});