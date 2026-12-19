import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { sanitizeOnboardingStateForClient } from './sanitize-draft';
import {
  mergeOnboardingStatePreservingBrowserFields,
  ONBOARDING_BROWSER_IMAGE_PLACEHOLDER,
} from './onboarding-browser-owned-state';
import { emptyOnboardingState } from './types';

describe('mergeOnboardingStatePreservingBrowserFields', () => {
  it('keeps password and tokens after sanitized server state', () => {
    const browser = {
      ...emptyOnboardingState(),
      phase: 'account_names' as const,
      password: 'local-secret-99',
      accessToken: 'access-abc',
      refreshToken: 'refresh-xyz',
    };
    const server = sanitizeOnboardingStateForClient({
      ...browser,
      phase: 'account_names',
    });
    assert.equal(server.password, undefined);
    const merged = mergeOnboardingStatePreservingBrowserFields(browser, server);
    assert.equal(merged.password, 'local-secret-99');
    assert.equal(merged.accessToken, 'access-abc');
    assert.equal(merged.refreshToken, 'refresh-xyz');
  });

  it('keeps product imageDataUrl when server returns placeholder', () => {
    const image = 'data:image/png;base64,abc';
    const browser = {
      ...emptyOnboardingState(),
      phase: 'products' as const,
      products: [
        {
          localId: 'p1',
          name: 'Bread',
          price: '10',
          description: 'Fresh',
          imageDataUrl: image,
          confirmed: true,
        },
      ],
    };
    const server = sanitizeOnboardingStateForClient(browser);
    assert.equal(server.products[0]?.imageDataUrl, ONBOARDING_BROWSER_IMAGE_PLACEHOLDER);
    const merged = mergeOnboardingStatePreservingBrowserFields(browser, server);
    assert.equal(merged.products[0]?.imageDataUrl, image);
  });

  it('maps draft photo onto finalized product with new localId', () => {
    const draftImage = 'data:image/png;base64,bbb';
    const browser = {
      ...emptyOnboardingState(),
      phase: 'products' as const,
      products: [],
      productDraft: { name: 'Mug', imageDataUrl: draftImage },
    };
    const server = {
      ...emptyOnboardingState(),
      phase: 'products' as const,
      products: [
        {
          localId: 'server-id',
          name: 'Mug',
          price: '10',
          description: 'Nice',
          imageDataUrl: ONBOARDING_BROWSER_IMAGE_PLACEHOLDER,
          confirmed: true,
        },
      ],
      productDraft: undefined,
    };
    const merged = mergeOnboardingStatePreservingBrowserFields(browser, server);
    assert.equal(merged.products[0]?.imageDataUrl, draftImage);
  });
});