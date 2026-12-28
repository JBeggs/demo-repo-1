import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { emptyOnboardingState } from './types';
import {
  SOCIAL_CONFIRM_YES_TOKEN,
  SOCIAL_CONFIRM_EDIT_TOKEN,
} from './social-auth-tokens';

describe('social_confirm scripted turns', () => {
  it('yes continue advances to company_name and skips password', () => {
    const state = {
      ...emptyOnboardingState(),
      chatLanguage: 'en' as const,
      phase: 'social_confirm' as const,
      authMode: 'social' as const,
      email: 'sam@example.com',
      firstName: 'Sam',
      lastName: 'Social',
      socialProfilePending: true,
      billingPlanId: 'free' as const,
    };
    const turn = runScriptedOnboardingTurn([{ id: 'u', role: 'user', content: SOCIAL_CONFIRM_YES_TOKEN, createdAt: 1 }], state);
    assert.equal(turn.state.phase, 'company_name');
    assert.equal(turn.state.authMode, 'social');
    assert.equal(turn.state.socialAuthConfirmed, true);
    assert.equal(turn.state.password, undefined);
  });

  it('edit details opens account_names while keeping social auth', () => {
    const state = {
      ...emptyOnboardingState(),
      chatLanguage: 'en' as const,
      billingPlanId: 'free' as const,
      phase: 'social_confirm' as const,
      authMode: 'social' as const,
      email: 'sam@example.com',
      firstName: 'Sam',
      lastName: 'Social',
      socialProfilePending: true,
    };
    const turn = runScriptedOnboardingTurn([{ id: 'u', role: 'user', content: SOCIAL_CONFIRM_EDIT_TOKEN, createdAt: 1 }], state);
    assert.equal(turn.state.phase, 'account_names');
    assert.equal(turn.state.authMode, 'social');
    assert.equal(turn.state.socialProfileEditMode, true);
  });

  it('edit details persists edited names and keeps social when email unchanged', () => {
    const base = {
      ...emptyOnboardingState(),
      chatLanguage: 'en' as const,
      billingPlanId: 'free' as const,
      phase: 'social_confirm' as const,
      authMode: 'social' as const,
      email: 'sam@example.com',
      firstName: 'Sam',
      lastName: 'Social',
      socialProfilePending: true,
    };
    const msg = (content: string, at: number) =>
      ({ id: `u${at}`, role: 'user' as const, content, createdAt: at });
    let turn = runScriptedOnboardingTurn([msg(SOCIAL_CONFIRM_EDIT_TOKEN, 1)], base);
    turn = runScriptedOnboardingTurn([msg('Alex', 2)], turn.state);
    assert.equal(turn.state.firstName, 'Alex');
    turn = runScriptedOnboardingTurn([msg('Edited', 3)], turn.state);
    assert.equal(turn.state.lastName, 'Edited');
    assert.equal(turn.state.phase, 'account_email');
    turn = runScriptedOnboardingTurn([msg('sam@example.com', 4)], turn.state);
    assert.equal(turn.state.phase, 'company_name');
    assert.equal(turn.state.authMode, 'social');
    assert.equal(turn.state.password, undefined);
    assert.equal(turn.state.firstName, 'Alex');
    assert.equal(turn.state.lastName, 'Edited');
  });

  it('edit details switches to password when email changes', () => {
    const base = {
      ...emptyOnboardingState(),
      chatLanguage: 'en' as const,
      billingPlanId: 'free' as const,
      phase: 'social_confirm' as const,
      authMode: 'social' as const,
      email: 'sam@example.com',
      firstName: 'Sam',
      lastName: 'Social',
      socialProfilePending: true,
    };
    const msg = (content: string, at: number) =>
      ({ id: `u${at}`, role: 'user' as const, content, createdAt: at });
    let turn = runScriptedOnboardingTurn([msg(SOCIAL_CONFIRM_EDIT_TOKEN, 1)], base);
    turn = runScriptedOnboardingTurn([msg('Sam', 2)], turn.state);
    turn = runScriptedOnboardingTurn([msg('Social', 3)], turn.state);
    turn = runScriptedOnboardingTurn([msg('new-owner@example.com', 4)], turn.state);
    assert.equal(turn.state.phase, 'account_password');
    assert.equal(turn.state.authMode, 'password');
    assert.equal(turn.state.email, 'new-owner@example.com');
    assert.equal(turn.state.socialProvider, undefined);
  });
});