import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LANGUAGE_OPTIONS } from '@/lib/i18n/onboarding-languages';
import { SCRIPTED_CHAT_LANG_CODES } from '@/lib/i18n/scripted-chat-lang';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { normalizeOnboardingMessages } from './onboarding-chat-sanitize';
import {
  assertNoPlanListingsOutsidePicker,
  stripReadOnlyPricingEmbeds,
} from './onboarding-plan-chat-content';
import { buildOnboardingPricingPlanCards } from './onboarding-pricing-plans';
import { repairOnboardingRestore } from './onboarding-restore';
import { emptyOnboardingState, type ChatMessage } from './types';
import { seedOpeningMessages } from './opening-turn';

function pickLanguageUserMessage(label: string): ChatMessage {
  return { id: `u-${label}`, role: 'user', content: label, createdAt: Date.now() };
}

function assistantWithReadOnlyPlans(content: string): ChatMessage {
  const built = buildOnboardingPricingPlanCards('en');
  return {
    id: 'legacy-pricing',
    role: 'assistant',
    content,
    createdAt: 1,
    embedPricingPlans: true,
    pricingPlans: built.plans,
    pricingPlansLead: built.lead,
  };
}

describe('onboarding plan chat content', () => {
  it('after language pick, assistant text has no plan prices (all scripted languages)', () => {
    for (const lang of SCRIPTED_CHAT_LANG_CODES) {
      const label = LANGUAGE_OPTIONS.find((l) => l.code === lang)?.label ?? lang;
      const messages: ChatMessage[] = [
        ...seedOpeningMessages(),
        pickLanguageUserMessage(label),
      ];
      const turn = runScriptedOnboardingTurn(messages, emptyOnboardingState());
      assert.equal(turn.pricingPlansSelectable, true);
      assert.equal(turn.pricingPlans, undefined);
      const assistant: ChatMessage = {
        id: 'a1',
        role: 'assistant',
        content: turn.assistantMessage,
        createdAt: 2,
        embedPricingPlans: true,
        pricingPlansSelectable: true,
        pricingPlansLead: turn.pricingPlansLead,
      };
      assertNoPlanListingsOutsidePicker([...messages, assistant]);
    }
  });

  it('strips legacy read-only plan embeds and keeps selectable picker only', () => {
    const legacy = assistantWithReadOnlyPlans('Compare plans below.');
    const selectable: ChatMessage = {
      id: 'pick',
      role: 'assistant',
      content: 'First, pick the plan that fits you today.',
      createdAt: 2,
      embedPricingPlans: true,
      pricingPlansSelectable: true,
      pricingPlansLead: 'Choose the plan you want to start on.',
    };
    const cleaned = stripReadOnlyPricingEmbeds([legacy, selectable]);
    assert.equal(cleaned.filter((m) => m.embedPricingPlans).length, 1);
    assert.equal(cleaned[1]?.pricingPlansSelectable, true);
    assert.equal(cleaned[1]?.pricingPlans, undefined);
    assertNoPlanListingsOutsidePicker(cleaned);
  });

  it('normalizes stored history with duplicate pricing embeds', () => {
    const raw: ChatMessage[] = [
      ...seedOpeningMessages(),
      pickLanguageUserMessage('English'),
      assistantWithReadOnlyPlans('Plans:'),
      {
        id: 'pick',
        role: 'assistant',
        content: 'First, pick the plan that fits you today.',
        createdAt: 3,
        embedPricingPlans: true,
        pricingPlansSelectable: true,
      },
    ];
    const normalized = normalizeOnboardingMessages(raw, { chatLanguage: 'en', phase: 'choose_plan' });
    assert.equal(normalized.some((m) => m.embedPricingPlans && !m.pricingPlansSelectable), false);
    assertNoPlanListingsOutsidePicker(normalized);
  });

  it('repair on choose_plan drops read-only embed before adding picker', () => {
    const state = { ...emptyOnboardingState(), phase: 'choose_plan' as const, chatLanguage: 'en' as const };
    const messages: ChatMessage[] = [
      ...seedOpeningMessages(),
      pickLanguageUserMessage('English'),
      assistantWithReadOnlyPlans('Free to build and launch'),
    ];
    const repaired = repairOnboardingRestore({ state, messages });
    assert.equal(
      repaired.messages.filter((m) => m.embedPricingPlans && m.pricingPlansSelectable).length,
      1
    );
    assertNoPlanListingsOutsidePicker(repaired.messages);
  });
});