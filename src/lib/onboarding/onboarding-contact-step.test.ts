import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { emptyOnboardingState, type ChatMessage } from './types';
import { ownerEmailContactLabel } from './onboarding-quick-reply-policy';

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

const atContact = () => ({
  ...emptyOnboardingState(),
  billingPlanId: 'free',
  chatLanguage: 'en' as const,
  phase: 'contact' as const,
  email: 'jody@gmail.com',
  password: 'x',
  companyName: 'Co',
  whatYouSell: 'Shop',
  addressLine: '1 Road, City',
  contextSkipped: { ...contextSkipped },
});

describe('onboarding contact step', () => {
  it('quick replies use real owner email label, not fake examples', () => {
    const state = atContact();
    const turn = runScriptedOnboardingTurn([], state);
    assert.ok(turn.quickReplies?.includes(ownerEmailContactLabel('jody@gmail.com')));
    assert.ok(turn.quickReplies?.every((o) => !/hello@myshop|555\s*0100/i.test(o)));
  });

  it('comma-separated email and phone in one message accepts both', () => {
    const state = atContact();
    const turn = runScriptedOnboardingTurn(
      [userMsg('jody@gmail.com, 082 555 1234')],
      state
    );
    assert.equal(turn.state.contactEmail, 'jody@gmail.com');
    assert.ok(turn.state.contactPhone?.startsWith('+27'));
    assert.equal(turn.state.phase, 'brand_colors');
  });

  it('email, phone list prompts for phone number only', () => {
    const state = { ...atContact(), contactCollectField: 'phone' as const };
    const turn = runScriptedOnboardingTurn([userMsg('email, phone')], state);
    assert.match(turn.assistantMessage, /phone/i);
    assert.equal(turn.state.contactCollectField, 'phone');
  });

  it('phone only at combined contact prompt advances to brand colours', () => {
    const state = atContact();
    const turn = runScriptedOnboardingTurn([userMsg('082 555 1234')], state);
    assert.ok(turn.state.contactPhone?.startsWith('+27'));
    assert.equal(turn.state.phase, 'brand_colors');
  });

  it('owner email intent then phone skip advances to brand colours', () => {
    const state = atContact();
    const afterOwner = runScriptedOnboardingTurn(
      [userMsg(ownerEmailContactLabel('jody@gmail.com'))],
      state
    );
    assert.equal(afterOwner.state.contactEmail, 'jody@gmail.com');
    const afterSkip = runScriptedOnboardingTurn(
      [userMsg(ownerEmailContactLabel('jody@gmail.com')), userMsg('Skip')],
      afterOwner.state
    );
    assert.equal(afterSkip.state.phase, 'brand_colors');
    assert.equal(afterSkip.state.contactPhoneSkipped, true);
  });
});