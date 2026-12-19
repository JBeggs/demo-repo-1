import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LANGUAGE_OPTIONS } from '@/lib/i18n/onboarding-languages';
import { ONBOARDING_UI_EN, ONBOARDING_UI_KEYS, uiString } from '@/lib/i18n/onboarding-ui';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { emptyOnboardingState } from './types';
import { seedOpeningMessages } from './opening-turn';
import { onboardingPlanToken } from './onboarding-plan-selection';

const LANGUAGE_MARKERS: Record<string, { mustNotMatch?: RegExp; mustMatch: RegExp }> = {
  en: { mustMatch: /What email should we use for your owner account/i },
  af: { mustMatch: /e-pos.*eienaarsrekening/i },
  zu: { mustMatch: /imeyili yomninimboni/i },
  xh: { mustMatch: /i-imeyile esiyisebenzisele i-akhawunti yakho yomnini/i, mustNotMatch: /What email should we use/i },
};

describe('onboarding language picker', () => {
  it('offers only fully scripted or AI-translated languages', () => {
    const codes = LANGUAGE_OPTIONS.map((l) => l.code);
    assert.deepEqual(codes, ['en', 'af', 'zu', 'xh', 'other']);
  });

  for (const opt of LANGUAGE_OPTIONS.filter((l) => l.code !== 'other')) {
    it(`after ${opt.label}, account email prompt is localized`, () => {
      const messages = [...seedOpeningMessages(), { id: 'u1', role: 'user' as const, content: opt.label, createdAt: 2 }];
      const afterLang = runScriptedOnboardingTurn(messages, emptyOnboardingState());
      assert.equal(afterLang.state.chatLanguage, opt.code);
      assert.equal(afterLang.state.phase, 'choose_plan');
      const turn = runScriptedOnboardingTurn(
        [
          ...messages,
          { id: 'u2', role: 'user' as const, content: onboardingPlanToken('free'), createdAt: 3 },
        ],
        afterLang.state
      );
      assert.equal(turn.state.phase, 'account_email');
      const markers = LANGUAGE_MARKERS[opt.code];
      assert.match(turn.assistantMessage, markers.mustMatch);
      if (markers.mustNotMatch) {
        assert.ok(!markers.mustNotMatch.test(turn.assistantMessage), turn.assistantMessage);
      }
      const gmail = turn.quickReplies?.find((o) => /gmail|Gmail/i.test(o));
      if (gmail && opt.code !== 'en') {
        assert.ok(!/^Use a Gmail I check daily$/i.test(gmail), gmail);
      }
    });
  }

  it('isiXhosa ui table has every key and none fall back silently to English copy', () => {
    for (const key of ONBOARDING_UI_KEYS) {
      const xhVal = uiString('xh', key);
      assert.ok(xhVal.length > 0, key);
      if (key === 'passwordFieldPlaceholder') continue; // shares "password" token with English
      if (ONBOARDING_UI_EN[key].length > 40) {
        assert.notEqual(
          xhVal,
          ONBOARDING_UI_EN[key],
          `xh.${key} must not be identical English`
        );
      }
    }
    assert.match(uiString('xh', 'shiftEnterNewLine'), /Shift\+Enter/i);
  });
});