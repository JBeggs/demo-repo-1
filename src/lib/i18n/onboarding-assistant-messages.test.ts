import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ONBOARDING_ASSISTANT_MESSAGE_KEYS,
  assistantMessage,
  businessContextIntroMessage,
} from './onboarding-assistant-copy';
import {
  CONTEXT_FIELD_ORDER,
  contextPrompt,
} from '@/lib/onboarding/onboarding-context';
import { PAGE_CONTENT_ORDER, pageContentPrompt } from '@/lib/onboarding/onboarding-page-content';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { emptyOnboardingState } from '@/lib/onboarding/types';

const SCRIPTED = ['af', 'zu', 'xh'] as const;

describe('onboarding assistant script copy', () => {
  it('every assistant message key has af, zu, and xh', () => {
    for (const key of ONBOARDING_ASSISTANT_MESSAGE_KEYS) {
      const en = assistantMessage('en', key);
      assert.ok(en.trim(), `${key} missing en`);
      for (const lang of SCRIPTED) {
        const tr = assistantMessage(lang, key);
        assert.ok(tr.trim(), `${key} missing ${lang}`);
      }
    }
  });

  it('context prompts are localized for scripted languages', () => {
    for (const field of CONTEXT_FIELD_ORDER) {
      const en = contextPrompt(field, 'en');
      for (const lang of SCRIPTED) {
        const tr = contextPrompt(field, lang);
        assert.ok(tr.trim(), `${field} missing ${lang}`);
        assert.notEqual(tr, en, `${field} still English for ${lang}`);
      }
    }
  });

  it('page content prompts are localized', () => {
    for (const key of PAGE_CONTENT_ORDER) {
      const en = pageContentPrompt(key, 'en');
      for (const lang of SCRIPTED) {
        const tr = pageContentPrompt(key, lang);
        assert.ok(tr.trim());
        assert.notEqual(tr, en, `${key} page prompt English for ${lang}`);
      }
    }
  });

  it('business context intro is not English when chat is Afrikaans', () => {
    const intro = businessContextIntroMessage('af', contextPrompt('target_customers', 'af'));
    const enIntro = businessContextIntroMessage('en', contextPrompt('target_customers', 'en'));
    assert.ok(!/\bGreat\b/.test(intro));
    assert.notEqual(intro.trim(), enIntro.trim());
    assert.ok(intro.includes('deur'));
  });

  it('scripted turn after business type uses localized intro in Afrikaans', () => {
    const state = {
      ...emptyOnboardingState(),
      billingPlanId: 'free',
      chatLanguage: 'af' as const,
      phase: 'what_you_sell' as const,
      companyName: 'Toets',
      email: 'a@b.co',
      password: 'secret-12',
    };
    const turn = runScriptedOnboardingTurn(
      [{ id: 'u1', role: 'user', content: 'Bakery & food', createdAt: 1 }],
      state
    );
    assert.equal(turn.state.phase, 'business_context');
    assert.ok(!turn.assistantMessage.includes('Great —'));
    assert.ok(!turn.assistantMessage.includes('Who do you most want'));
    assert.ok(turn.assistantMessage.includes('deur'));
  });
});