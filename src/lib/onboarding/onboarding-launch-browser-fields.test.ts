import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mergeOnboardingStatePreservingBrowserFields } from './onboarding-browser-owned-state';
import { resolveOnboardingStateForLaunch } from './onboarding-launch-state';
import { ONBOARDING_PROGRESS_STORAGE_KEY, saveOnboardingProgress } from './onboarding-persist';
import { emptyOnboardingState } from './types';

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

describe('launch browser-owned fields', () => {
  it('resolveOnboardingStateForLaunch keeps live password and product images', () => {
    ensureTestLocalStorage();
    saveOnboardingProgress({
      state: {
        ...emptyOnboardingState(),
        email: 'a@example.com',
        products: [
          {
            localId: 'p1',
            name: 'X',
            price: '1',
            description: 'd',
            imageDataUrl: '[stored-in-browser]',
            confirmed: true,
          },
        ],
      },
      messages: [],
      screen: 'review',
    });
    const live = {
      ...emptyOnboardingState(),
      email: 'a@example.com',
      password: 'livepass123',
      products: [
        {
          localId: 'p1',
          name: 'X',
          price: '1',
          description: 'd',
          imageDataUrl: 'data:image/png;base64,AAA',
          confirmed: true,
        },
      ],
    };
    const resolved = resolveOnboardingStateForLaunch(live);
    assert.equal(resolved.password, 'livepass123');
    assert.equal(resolved.products[0]?.imageDataUrl, 'data:image/png;base64,AAA');
    globalThis.localStorage.removeItem(ONBOARDING_PROGRESS_STORAGE_KEY);
  });

  it('finalized product keeps draft image when localId changes', () => {
    const browser = {
      ...emptyOnboardingState(),
      products: [],
      productDraft: { name: 'X', imageDataUrl: 'data:image/png;base64,BBB' },
    };
    const server = {
      ...emptyOnboardingState(),
      products: [
        {
          localId: 'new',
          name: 'X',
          price: '1',
          description: 'd',
          imageDataUrl: '[stored-in-browser]',
          confirmed: true,
        },
      ],
      productDraft: undefined,
    };
    const merged = mergeOnboardingStatePreservingBrowserFields(browser, server);
    assert.equal(merged.products[0]?.imageDataUrl, 'data:image/png;base64,BBB');
  });
});