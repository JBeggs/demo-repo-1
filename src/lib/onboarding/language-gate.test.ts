import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import { ensureLanguageFirst } from './language-gate';

describe('ensureLanguageFirst', () => {
  it('does not reset to language when draft lost chatLanguage but user is on logo pick', () => {
    const state = {
      ...emptyOnboardingState(),
      phase: 'logo' as const,
      brandingStep: 'logo_pick' as const,
      email: 'owner@test.com',
      companyName: 'Co',
    };
    const result = ensureLanguageFirst(state, []);
    assert.equal(result.state.phase, 'logo');
    assert.equal(result.state.chatLanguage, 'en');
    assert.equal(result.quickReplies, null);
  });
});