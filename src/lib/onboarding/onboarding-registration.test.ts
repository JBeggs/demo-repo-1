import assert from 'node:assert/strict';
import { describe, it, beforeEach } from 'node:test';
import {
  normalizeSaPhoneDigits,
  parseSaPhoneInput,
} from './onboarding-field-validation';
import {
  ownerEmailRegistrationStamp,
  ownerEmailTakenQuickReplyLabels,
  OWNER_EMAIL_MY_ACCOUNT_TOKEN,
} from './onboarding-registration-tokens';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { emptyOnboardingState, type ChatMessage } from './types';
import { resetOnboardingRegistrationRateLimitsForTests } from '@/lib/server/onboarding-registration-rate-limit';
import { checkOnboardingRegistrationAvailability } from '@/lib/server/onboarding-registration-check';

function userMsg(content: string): ChatMessage {
  return { id: `u-${content.length}`, role: 'user', content, createdAt: Date.now() };
}

describe('onboarding registration validation', () => {
  it('normalizes SA phones to +27 E.164', () => {
    assert.equal(normalizeSaPhoneDigits('0827000123'), '27827000123');
    const local = parseSaPhoneInput('0827000123');
    assert.equal(local.ok, true);
    if (local.ok) assert.equal(local.value, '+27827000123');
    const intl = parseSaPhoneInput('+27 82 700 0123');
    assert.equal(intl.ok, true);
    if (intl.ok) assert.equal(intl.value, '+27827000123');
  });

  it('owner email taken shows chat choices and my-account advances to password', () => {
    const email = 'taken@example.com';
    const base = {
      ...emptyOnboardingState(),
      chatLanguage: 'en' as const,
      phase: 'account_email' as const,
      billingPlanId: 'grow' as const,
      ownerEmailRegistration: ownerEmailRegistrationStamp(email, false),
      pendingOwnerEmail: email,
    };
    const turn = runScriptedOnboardingTurn([userMsg(email)], base);
    assert.match(turn.assistantMessage, /already on 3Pillars/i);
    assert.ok(turn.quickReplies?.some((q) => /my account/i.test(q)));

    const after = runScriptedOnboardingTurn(
      [userMsg(email), userMsg(OWNER_EMAIL_MY_ACCOUNT_TOKEN)],
      base
    );
    assert.equal(after.state.email, email);
    assert.equal(after.state.phase, 'account_password');
    assert.equal(after.state.ownerEmailUseExistingAccount, true);
  });

  it('available stamped email advances to password step', () => {
    const email = 'free@example.com';
    const base = {
      ...emptyOnboardingState(),
      chatLanguage: 'en' as const,
      phase: 'account_email' as const,
      billingPlanId: 'grow' as const,
      ownerEmailRegistration: ownerEmailRegistrationStamp(email, true),
    };
    const turn = runScriptedOnboardingTurn([userMsg(email)], base);
    assert.equal(turn.state.email, email);
    assert.equal(turn.state.phase, 'account_names');
  });

  it('quick reply labels include password path labels', () => {
    const labels = ownerEmailTakenQuickReplyLabels('en');
    assert.equal(labels.length, 2);
    assert.ok(labels[0]!.toLowerCase().includes('password'));
  });
});

describe('check-availability server helper', () => {
  beforeEach(() => {
    resetOnboardingRegistrationRateLimitsForTests();
  });

  it('phone check is format-only when backend has no phone lookup', async () => {
    const req = new Request('https://example.com', { method: 'POST' });
    const result = await checkOnboardingRegistrationAvailability(req, 'phone', '0827000123');
    assert.equal(result.lookupSupported, false);
    assert.equal(result.available, true);
  });
});