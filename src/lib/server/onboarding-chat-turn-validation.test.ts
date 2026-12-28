import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { CONTEXT_FIELD_ORDER, contextFieldFilled } from '@/lib/onboarding/onboarding-context';
import { onboardingProgressForPhase } from '@/lib/onboarding/onboarding-progress';
import type { ChatMessage } from '@/lib/onboarding/types';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import { runScriptedOnboardingTurn } from './onboarding-script';

function accountReadyState(lang: 'en' | 'af' | 'zu' | 'xh' = 'en') {
  return {
    ...emptyOnboardingState(),
    chatLanguage: lang,
    billingPlanId: 'free' as const,
    email: 'owner@example.com',
    firstName: 'Sam',
    lastName: 'Owner',
    password: 'secret-12345',
    phase: 'company_name' as const,
  };
}

describe('onboarding chat turn validationError', () => {
  it('password saved continues with company name prompt (not validation)', () => {
    const state = accountReadyState('en');
    const messages: ChatMessage[] = [
      {
        id: 'u1',
        role: 'user',
        content: uiString('en', 'passwordSaved'),
        createdAt: 1,
      },
    ];
    const turn = runScriptedOnboardingTurn(messages, state);
    assert.notEqual(turn.validationError, true);
    assert.match(turn.assistantMessage, /Thanks/i);
    assert.equal(turn.state.phase, 'company_name');
  });

  it('invalid account email is flagged validationError', () => {
    const state = {
      ...emptyOnboardingState(),
      chatLanguage: 'en' as const,
      billingPlanId: 'free' as const,
      phase: 'account_email' as const,
    };
    const messages: ChatMessage[] = [
      { id: 'u1', role: 'user', content: 'not-an-email', createdAt: 1 },
    ];
    const turn = runScriptedOnboardingTurn(messages, state);
    assert.equal(turn.validationError, true);
    assert.equal(turn.state.phase, 'account_email');
  });
});

describe('business_context step counter', () => {
  it('advances by +1 per answered question in ask order', () => {
    let state = {
      ...accountReadyState('en'),
      companyName: 'Lantern Co',
      whatYouSell: 'Bakery & food',
      phase: 'business_context' as const,
      contextCollectField: 'target_customers' as const,
    };
    let messages: ChatMessage[] = [];
    let prevStep = onboardingProgressForPhase(state, 'en').stepInSection;
    assert.equal(prevStep, 3);

    for (const field of CONTEXT_FIELD_ORDER) {
      const filled = CONTEXT_FIELD_ORDER.filter((f) => contextFieldFilled(state, f)).length;
      assert.equal(
        onboardingProgressForPhase(state, 'en').stepInSection,
        3 + filled,
        `step while asking ${field}`
      );

      const answer =
        field === 'social' || field === 'hours' || field === 'cta'
          ? 'Skip'
          : `answer-${field}`;
      messages = [
        ...messages,
        { id: `u-${field}`, role: 'user', content: answer, createdAt: Date.now() },
      ];
      const turn = runScriptedOnboardingTurn(messages, state);
      state = turn.state;
      if (state.phase !== 'business_context') break;

      const stepAfter = onboardingProgressForPhase(state, 'en').stepInSection;
      assert.equal(stepAfter, prevStep + 1, `after answering ${field}`);
      prevStep = stepAfter;
    }
  });
});