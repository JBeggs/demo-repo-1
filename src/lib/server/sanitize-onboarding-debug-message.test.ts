import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { sanitizeOnboardingDebugMessage } from './sanitize-onboarding-debug-message';

describe('sanitizeOnboardingDebugMessage', () => {
  it('redacts bearer tokens and long secrets', () => {
    const out = sanitizeOnboardingDebugMessage('Failed: Bearer eyJhbGciOiJIUzI1NiJ9.abc.def');
    assert.ok(!out.includes('eyJhbGci'));
    assert.match(out, /\[redacted\]/);
  });

  it('returns empty for blank input', () => {
    assert.equal(sanitizeOnboardingDebugMessage('   '), '');
  });
});