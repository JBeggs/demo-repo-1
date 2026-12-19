import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import {
  ONBOARDING_PROGRESS_STORAGE_KEY,
  loadOnboardingProgress,
  saveOnboardingProgress,
} from './onboarding-persist';
import {
  detectOnboardingRestoreMismatch,
  pickNewestOnboardingSnapshot,
  prepareOutboundChatMessage,
  repairOnboardingRestore,
} from './onboarding-restore';
import { REGEN_LOGO_TOKEN } from './onboarding-logo-generation-turn';

function ensureTestLocalStorage(): void {
  if (typeof globalThis.window === 'undefined') {
    (globalThis as { window?: Window }).window = globalThis as unknown as Window;
  }
  if (typeof globalThis.localStorage === 'undefined') {
    const store = new Map<string, string>();
    globalThis.localStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => store.delete(key),
      clear: () => store.clear(),
      key: () => null,
      length: 0,
    } as Storage;
  }
}

describe('onboarding persist snapshot', () => {
  it('saves state messages and quickReplies atomically with revision', () => {
    ensureTestLocalStorage();
    localStorage.removeItem(ONBOARDING_PROGRESS_STORAGE_KEY);
    const r1 = saveOnboardingProgress({
      state: { ...emptyOnboardingState(), phase: 'logo', chatLanguage: 'en' },
      messages: [{ id: '1', role: 'assistant', content: 'Logo step', createdAt: 1 }],
      screen: 'chat',
      quickReplies: ['Skip, surprise me'],
    });
    assert.equal(r1.ok, true);
    const loaded = loadOnboardingProgress();
    assert.ok(loaded);
    assert.equal(loaded!.messages.length, 1);
    assert.equal(loaded!.state.phase, 'logo');
    assert.deepEqual(loaded!.quickReplies, ['Skip, surprise me']);
    assert.ok((loaded!.revision ?? 0) >= 1);
    assert.ok((loaded!.updatedAt ?? 0) > 0);
    localStorage.removeItem(ONBOARDING_PROGRESS_STORAGE_KEY);
  });

  it('pickNewestOnboardingSnapshot prefers newer updatedAt', () => {
    const older = {
      version: 1 as const,
      updatedAt: 100,
      revision: 2,
      state: emptyOnboardingState(),
      messages: [],
      screen: 'chat' as const,
    };
    const newer = {
      ...older,
      updatedAt: 200,
      revision: 1,
      messages: [{ id: 'a', role: 'assistant' as const, content: 'newer', createdAt: 2 }],
    };
    const picked = pickNewestOnboardingSnapshot(older, newer);
    assert.equal(picked?.messages[0]?.content, 'newer');
  });

  it('retries with slim payload after QuotaExceeded', () => {
    ensureTestLocalStorage();
    localStorage.removeItem(ONBOARDING_PROGRESS_STORAGE_KEY);
    const huge = 'x'.repeat(6_000_000);
    const original = localStorage.setItem.bind(localStorage);
    let calls = 0;
    localStorage.setItem = (key: string, value: string) => {
      calls += 1;
      if (calls === 1 && key === ONBOARDING_PROGRESS_STORAGE_KEY) {
        throw new DOMException('quota', 'QuotaExceededError');
      }
      original(key, value);
    };
    try {
      const res = saveOnboardingProgress({
        state: {
          ...emptyOnboardingState(),
          phase: 'logo',
          chatLanguage: 'en',
          products: [
            {
              localId: 'p',
              name: 'Big',
              description: 'd',
              price: '1',
              slug: 'big',
              imageDataUrl: huge,
            },
          ],
        },
        messages: [{ id: '1', role: 'assistant', content: huge, createdAt: 1 }],
        screen: 'chat',
      });
      assert.equal(res.ok, true);
      const loaded = loadOnboardingProgress();
      assert.ok(loaded);
      assert.ok((loaded!.messages[0]?.content.length ?? 0) < huge.length);
    } finally {
      localStorage.setItem = original;
      localStorage.removeItem(ONBOARDING_PROGRESS_STORAGE_KEY);
    }
  });
});

describe('onboarding restore repair', () => {
  it('detects account email state with logo chat ahead', () => {
    const state = { ...emptyOnboardingState(), phase: 'account_email' as const, chatLanguage: 'en' };
    const messages = [
      { id: '1', role: 'assistant' as const, content: 'Describe your logo style.', createdAt: 1 },
      { id: '2', role: 'user' as const, content: 'Skip', createdAt: 2 },
    ];
    assert.ok(detectOnboardingRestoreMismatch(state, messages));
    const repaired = repairOnboardingRestore({ state, messages });
    assert.equal(repaired.state.phase, 'account_email');
    assert.ok(repaired.repaired);
    assert.ok(
      repaired.messages.some((m) => m.role === 'assistant' && /owner account|email address/i.test(m.content))
    );
    assert.ok(!repaired.messages.some((m) => /Describe your logo/i.test(m.content)));
  });

  it('blocks regen logo token during account email phase', () => {
    const state = { ...emptyOnboardingState(), phase: 'account_email' as const, chatLanguage: 'en' };
    const blocked = prepareOutboundChatMessage(REGEN_LOGO_TOKEN, state);
    assert.equal(blocked.ok, false);
    if (!blocked.ok) assert.equal(blocked.reason, 'stale_quick_reply');
    const blockedLabel = prepareOutboundChatMessage('Regenerate logo options', state);
    assert.equal(blockedLabel.ok, false);
  });
});