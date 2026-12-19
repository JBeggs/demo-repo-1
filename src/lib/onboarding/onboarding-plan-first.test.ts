import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { emptyOnboardingState, type ChatMessage } from './types';
import { seedOpeningMessages } from './opening-turn';
import { onboardingPlanToken } from './onboarding-plan-selection';

function userMsg(content: string): ChatMessage {
  return { id: `u-${content.slice(0, 8)}`, role: 'user', content, createdAt: Date.now() };
}

describe('onboarding plan-first step', () => {
  it('after language, shows selectable plans then email after pick', () => {
    const messages: ChatMessage[] = [...seedOpeningMessages(), userMsg('English')];
    const afterLang = runScriptedOnboardingTurn(messages, emptyOnboardingState());
    assert.equal(afterLang.state.phase, 'choose_plan');
    assert.equal(afterLang.pricingPlansSelectable, true);
    assert.ok(afterLang.pricingPlansLead?.length);
    assert.ok(!afterLang.assistantMessage.includes('owner account'));

    const afterPlan = runScriptedOnboardingTurn(
      [...messages, userMsg(onboardingPlanToken('start'))],
      afterLang.state
    );
    assert.equal(afterPlan.state.phase, 'account_email');
    assert.equal(afterPlan.state.billingPlanId, 'start');
    assert.ok(afterPlan.assistantMessage.includes('owner account'));
    assert.equal(afterPlan.pricingPlansSelectable, undefined);
  });
});