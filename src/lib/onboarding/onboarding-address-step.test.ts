import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { applyAddressInput, titleCaseLocality } from './onboarding-address';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { emptyOnboardingState, type ChatMessage } from './types';

function userMsg(content: string): ChatMessage {
  return { id: `u-${content.length}`, role: 'user', content, createdAt: Date.now() };
}

const contextSkipped = {
  target_customers: true,
  tone: true,
  usp: true,
  service_area: true,
  hours: true,
  social: true,
  cta: true,
} as const;

const pastAddress = () => ({
  ...emptyOnboardingState(),
  billingPlanId: 'free',
  phase: 'address' as const,
  chatLanguage: 'en' as const,
  email: 'owner@test.com',
  password: 'secret',
  companyName: 'Real Shop',
  whatYouSell: 'Retail',
  contextSkipped: { ...contextSkipped },
});

describe('onboarding address step', () => {
  it('does not offer invented street addresses as quick replies', () => {
    const state = pastAddress();
    const turn = runScriptedOnboardingTurn([], state);
    assert.ok(turn.quickReplies?.every((o) => !/main rd|church st/i.test(o)));
  });

  it('asks for suburb after partial street-only input', () => {
    const state = pastAddress();
    const messages = [userMsg('88 Station Road')];
    const turn = runScriptedOnboardingTurn(messages, state);
    assert.match(turn.assistantMessage, /suburb/i);
    assert.ok(turn.quickReplies?.includes('Skip'));
  });

  it('online only completes address without invented values', () => {
    const state = pastAddress();
    const turn = runScriptedOnboardingTurn([userMsg('Online only, no street address')], state);
    assert.equal(turn.state.addressLine, 'Online only — no street address');
    assert.equal(turn.state.phase, 'contact');
  });

  it('title-cases city field for preview display', () => {
    const next = applyAddressInput({}, 'pretoria', 'city');
    assert.equal(next.city, 'Pretoria');
    assert.equal(titleCaseLocality('cape town'), 'Cape Town');
  });
});