import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseOwnerAccountName } from './owner-account-names';

describe('parseOwnerAccountName', () => {
  it('accepts a single name part and trims it', () => {
    assert.equal(parseOwnerAccountName('  Alex '), 'Alex');
    assert.equal(parseOwnerAccountName('jody'), 'jody');
    assert.equal(parseOwnerAccountName("O'Neil"), "O'Neil");
    assert.equal(parseOwnerAccountName('van der Merwe'), 'van der Merwe');
  });

  it('rejects empty, numeric and email-like input', () => {
    assert.equal(parseOwnerAccountName('   '), null);
    assert.equal(parseOwnerAccountName('1234'), null);
    assert.equal(parseOwnerAccountName('a@b.co'), null);
    assert.equal(parseOwnerAccountName('x'.repeat(61)), null);
  });
});
