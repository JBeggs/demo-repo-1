import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  defaultPolicyBody,
  isPolicyOwnerPlaceholderLine,
  sanitizePolicyBody,
} from './policy-placeholders';

describe('policy placeholders', () => {
  it('strips owner-only FAQ placeholder lines', () => {
    const raw =
      '# FAQ\n\n**Q?**\nAnswer.\n\n_Add more questions and answers that match your shop._';
    const cleaned = sanitizePolicyBody(raw);
    assert.ok(!cleaned.includes('Add more questions'));
    assert.ok(cleaned.includes('Answer.'));
  });

  it('default FAQ body has no customer-visible placeholder footer', () => {
    const body = defaultPolicyBody('faq', {
      name: 'Demo Shop',
      contact: { email: 'a@b.c' },
      preferredLanguage: 'en',
    });
    assert.ok(isPolicyOwnerPlaceholderLine('_Add more questions and answers that match your shop._'));
    assert.ok(!body.includes('Add more questions'));
  });
});