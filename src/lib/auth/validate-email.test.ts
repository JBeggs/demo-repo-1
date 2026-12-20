import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidEmail } from './validate-email';

test('isValidEmail accepts common addresses', () => {
  assert.equal(isValidEmail('owner@example.com'), true);
  assert.equal(isValidEmail('  jane+shop@co.za  '), true);
});

test('isValidEmail rejects invalid input', () => {
  assert.equal(isValidEmail(''), false);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail('@missing.com'), false);
});