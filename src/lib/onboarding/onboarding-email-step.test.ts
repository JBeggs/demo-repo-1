import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { emptyOnboardingState, type ChatMessage, type OnboardingState } from './types';
import { EXAMPLE_OWNER_EMAIL } from './onboarding-quick-reply-intent';
import { ownerEmailRegistrationStamp } from './onboarding-registration-tokens';
import { seedOpeningMessages } from './opening-turn';
import { stripOnboardingHintFromBubble } from './onboarding-options';
import { onboardingPlanToken } from './onboarding-plan-selection';

function userMsg(content: string): ChatMessage {
  return { id: `u-${content.slice(0, 8)}`, role: 'user', content, createdAt: Date.now() };
}

const emailPhaseState = () => ({ ...emptyOnboardingState(), chatLanguage: 'en' as const });

function stateAfterEnglishAndPlan(state: OnboardingState) {
  const afterLang = runScriptedOnboardingTurn(
    [...seedOpeningMessages(), userMsg('English')],
    state
  );
  return runScriptedOnboardingTurn(
    [...seedOpeningMessages(), userMsg('English'), userMsg(onboardingPlanToken('free'))],
    afterLang.state
  ).state;
}

describe('onboarding email step quick replies', () => {
  it('Gmail intent asks for typed address without looping options', () => {
    const messages: ChatMessage[] = [
      ...seedOpeningMessages(),
      userMsg('English'),
      userMsg('Use a Gmail I check daily'),
    ];
    const state = emailPhaseState();
    const afterLang = runScriptedOnboardingTurn(messages.slice(0, 2), state);
    assert.equal(afterLang.state.phase, 'choose_plan');
    const afterPlan = runScriptedOnboardingTurn(
      [...messages.slice(0, 2), userMsg(onboardingPlanToken('free'))],
      afterLang.state
    );
    assert.equal(afterPlan.state.phase, 'account_email');

    const turn = runScriptedOnboardingTurn(
      [...messages.slice(0, 2), userMsg(onboardingPlanToken('free')), ...messages.slice(2)],
      afterPlan.state
    );
    assert.match(turn.assistantMessage, /type/i);
    assert.equal(turn.quickReplies?.length ?? 0, 0);
    assert.equal(turn.state.email, undefined);
    assert.equal(turn.state.phase, 'account_email');
    assert.ok(!turn.assistantMessage.includes('What can I do here'));
  });

  it('valid typed email advances to owner name step', () => {
    const messages: ChatMessage[] = [
      ...seedOpeningMessages(),
      userMsg('English'),
      userMsg('Use a Gmail I check daily'),
      userMsg('jody.owner@gmail.com'),
    ];
    let state: OnboardingState = stateAfterEnglishAndPlan(emailPhaseState());
    state = runScriptedOnboardingTurn(messages.slice(0, 3), state).state;
    state = {
      ...state,
      ownerEmailRegistration: ownerEmailRegistrationStamp('jody.owner@gmail.com', true),
    };
    const turn = runScriptedOnboardingTurn(messages, state);
    assert.equal(turn.state.email, 'jody.owner@gmail.com');
    assert.equal(turn.state.phase, 'account_names');
  });

  it('owner names are asked as two separate steps: first name, then surname', () => {
    const state: OnboardingState = {
      ...stateAfterEnglishAndPlan(emailPhaseState()),
      email: 'jody.owner@gmail.com',
      phase: 'account_names',
    };
    const first = runScriptedOnboardingTurn([userMsg('Jody')], state);
    assert.equal(first.state.firstName, 'Jody');
    assert.equal(first.state.lastName, undefined);
    assert.equal(first.state.phase, 'account_names');
    assert.match(first.assistantMessage, /surname/i);
    assert.doesNotMatch(first.assistantMessage, /first/i);
    const second = runScriptedOnboardingTurn([userMsg('Jody'), userMsg('Owner')], first.state);
    assert.equal(second.state.firstName, 'Jody');
    assert.equal(second.state.lastName, 'Owner');
    assert.equal(second.state.phase, 'account_password');
  });

  it('example email chip is not stored as the real owner email', () => {
    const messages: ChatMessage[] = [
      ...seedOpeningMessages(),
      userMsg('English'),
      userMsg(EXAMPLE_OWNER_EMAIL),
    ];
    let state: OnboardingState = stateAfterEnglishAndPlan(emailPhaseState());
    const turn = runScriptedOnboardingTurn(messages, state);
    assert.equal(turn.state.email, undefined);
    assert.match(turn.assistantMessage, /example|email/i);
    assert.equal(turn.quickReplies?.length ?? 0, 0);
  });

  it('invalid free text at owner email is rejected with localized error', () => {
    const messages: ChatMessage[] = [
      ...seedOpeningMessages(),
      userMsg('isiXhosa'),
      userMsg('dfdf'),
    ];
    let state: OnboardingState = { ...emptyOnboardingState(), chatLanguage: 'xh' };
    state = runScriptedOnboardingTurn(messages.slice(0, 2), state).state;
    state = runScriptedOnboardingTurn(
      [...messages.slice(0, 2), userMsg(onboardingPlanToken('free'))],
      state
    ).state;
    const turn = runScriptedOnboardingTurn(messages, state);
    assert.equal(turn.state.phase, 'account_email');
    assert.equal(turn.state.email, undefined);
    assert.match(turn.assistantMessage, /imeyile|email/i);
    assert.match(turn.assistantMessage, /@/);
    assert.ok(!/Great — type the email/i.test(turn.assistantMessage));
  });

  it('stripOnboardingHintFromBubble removes legacy hint copy', () => {
    const messy =
      'Hello!\n\nWhat can I do here? Tap an option below or type your own answer.\n• English';
    const clean = stripOnboardingHintFromBubble(messy);
    assert.ok(!clean.includes('What can I do here'));
    assert.ok(clean.startsWith('Hello!'));
  });
});