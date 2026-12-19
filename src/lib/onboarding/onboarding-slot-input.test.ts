import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { shouldIgnoreForSlotFilling, slotFillingUserInput } from './onboarding-slot-input';
import { emptyOnboardingState } from './types';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { SCRIPTED_CHAT_LANG_CODES } from '@/lib/i18n/scripted-chat-lang';

describe('onboarding slot input guards', () => {
  it('ignores password confirmation messages', () => {
    const state = emptyOnboardingState();
    assert.ok(shouldIgnoreForSlotFilling('Password saved securely', state));
    assert.equal(slotFillingUserInput('Password saved securely', state), '');
    assert.equal(slotFillingUserInput('Valley Voice', state), 'Valley Voice');
  });

  it('ignores the localized password confirmation in every scripted language', () => {
    const state = emptyOnboardingState();
    for (const lang of SCRIPTED_CHAT_LANG_CODES) {
      const saved = uiString(lang, 'passwordSaved');
      assert.ok(shouldIgnoreForSlotFilling(saved, state), `${lang}: ${saved}`);
      assert.equal(slotFillingUserInput(saved, state), '');
    }
  });
});