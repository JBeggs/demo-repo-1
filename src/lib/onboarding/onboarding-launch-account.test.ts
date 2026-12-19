import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import { reviewFieldTab } from './onboarding-review-tabs';
import { ownerAccountEmailForLaunch, resolveOnboardingStateForLaunch } from './onboarding-launch-state';
import { mergeOnboardingStateForConfirm } from './onboarding-launch-confirm-state';
import { emailAlreadyRegisteredMessage } from '@/lib/server/onboarding-messages';
import {
  ONBOARDING_PROGRESS_STORAGE_KEY,
  saveOnboardingProgress,
} from './onboarding-persist';

function ensureTestLocalStorage(): void {
  if (typeof globalThis.window === 'undefined') {
    (globalThis as { window?: Window }).window = globalThis as unknown as Window;
  }
  if (typeof globalThis.localStorage !== 'undefined') return;
  const store = new Map<string, string>();
  globalThis.localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  } as Storage;
}

const base = () => ({
  ...emptyOnboardingState(),
  companyName: 'Shop',
  email: 'jody@kastelo.com',
  password: 'secret-password-12',
  contactEmail: 'jody@kastelo.com',
});

describe('owner account vs contact email at launch', () => {
  it('launch auth uses owner email field, not contact email alone', () => {
    const state = {
      ...base(),
      email: 'jody@kastelo.com',
      contactEmail: 'jody2@kastelo.com',
    };
    assert.equal(ownerAccountEmailForLaunch(state), 'jody@kastelo.com');
  });

  it('review field routing puts owner credentials on account tab', () => {
    assert.equal(reviewFieldTab('email'), 'account');
    assert.equal(reviewFieldTab('password'), 'account');
    assert.equal(reviewFieldTab('contactEmail'), 'contact');
  });

  it('email already registered copy points to Account tab not contact email', () => {
    const msg = emailAlreadyRegisteredMessage('jody@kastelo.com');
    assert.match(msg, /Account/i);
    assert.match(msg, /Owner account email/i);
    assert.match(msg, /not customer Contact email/i);
  });

  it('wrong-password copy explains prior launch may have created the account', async () => {
    const { emailRegisteredWrongPasswordMessage } = await import(
      '@/lib/server/onboarding-messages'
    );
    const msg = emailRegisteredWrongPasswordMessage('new@example.com');
    assert.match(msg, /earlier launch/i);
    assert.match(msg, /password/i);
  });

  it('resolveOnboardingStateForLaunch prefers live owner email over stale memory', () => {
    ensureTestLocalStorage();
    saveOnboardingProgress({
      state: { ...base(), email: 'old@kastelo.com' },
      messages: [],
      screen: 'review',
    });
    const live = { ...base(), email: 'jody2@kastelo.com' };
    assert.equal(resolveOnboardingStateForLaunch(live).email, 'jody2@kastelo.com');
    globalThis.localStorage.removeItem(ONBOARDING_PROGRESS_STORAGE_KEY);
  });

  it('mergeOnboardingStateForConfirm layers draft owner email when body supplies password', () => {
    const draft = sanitizeStateForDraft({
      ...base(),
      email: 'jody2@kastelo.com',
      contactEmail: 'jody2@kastelo.com',
    });
    const body = {
      ...base(),
      email: 'jody@kastelo.com',
      contactEmail: 'jody2@kastelo.com',
      password: 'secret-password-12',
    };
    const merged = mergeOnboardingStateForConfirm(body, draft);
    assert.equal(merged.email, 'jody@kastelo.com');
    assert.equal(merged.contactEmail, 'jody2@kastelo.com');
    assert.equal(merged.password, 'secret-password-12');
  });

  it('server draft merge never invents a password', () => {
    const draft = { ...base(), password: undefined };
    const body = { ...base(), password: 'secret-password-12' };
    const merged = mergeOnboardingStateForConfirm(body, draft);
    assert.equal(merged.password, 'secret-password-12');
    assert.ok(!JSON.stringify(merged).includes('undefined'));
  });
});

function sanitizeStateForDraft(state: ReturnType<typeof base>) {
  const { password: _p, accessToken: _a, refreshToken: _r, ...rest } = state;
  void _p;
  void _a;
  void _r;
  return rest;
}