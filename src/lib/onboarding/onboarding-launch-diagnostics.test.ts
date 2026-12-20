import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildOnboardingLaunchDiagnostics,
  formatLaunchDiagnosticsForHumans,
  launchAuthenticationFailureReason,
  productImageFlags,
} from './onboarding-launch-diagnostics';
import { emptyOnboardingState } from './types';
import { ONBOARDING_BROWSER_IMAGE_PLACEHOLDER } from './onboarding-browser-owned-state';

describe('onboarding launch diagnostics', () => {
  it('tracks password sources without echoing secret values', () => {
    const diag = buildOnboardingLaunchDiagnostics({
      step: 'account_setup',
      requestBody: { ...emptyOnboardingState(), email: 'a@example.com' },
      inMemory: {
        ...emptyOnboardingState(),
        email: 'a@example.com',
        password: 'secret-password-12',
      },
      merged: {
        ...emptyOnboardingState(),
        email: 'a@example.com',
        password: 'secret-password-12',
        accessToken: 'tok',
      },
    });
    const serialized = JSON.stringify(diag);
    assert.equal(diag.password.lengthGt0, true);
    assert.equal(diag.password.effectiveSource, 'in_memory');
    assert.equal(diag.accessToken.present, true);
    assert.doesNotMatch(serialized, /secret-password/);
    assert.doesNotMatch(serialized, /tok/);
    assert.equal(launchAuthenticationFailureReason(diag), 'credentials_present');
  });

  it('explains authentication_required when body omits password but memory had it', () => {
    const diag = buildOnboardingLaunchDiagnostics({
      step: 'account_setup',
      requestBody: { ...emptyOnboardingState(), email: 'a@example.com' },
      inMemory: {
        ...emptyOnboardingState(),
        email: 'a@example.com',
        password: 'only-in-memory',
      },
      merged: { ...emptyOnboardingState(), email: 'a@example.com' },
    });
    assert.equal(diag.password.sources.in_memory, true);
    assert.equal(diag.password.lengthGt0, false);
    assert.equal(launchAuthenticationFailureReason(diag), 'password_and_token_missing');
    const human = formatLaunchDiagnosticsForHumans({
      ...diag,
      failureReason: launchAuthenticationFailureReason(diag),
    });
    assert.match(human, /password: missing/);
    assert.match(human, /in_memory/);
    assert.doesNotMatch(human, /only-in-memory/);
  });

  it('counts product images without logging data URLs', () => {
    const diag = productImageFlags({
      ...emptyOnboardingState(),
      products: [
        {
          localId: '1',
          name: 'A',
          price: '1',
          description: 'd',
          imageDataUrl: 'data:image/png;base64,AAA',
          confirmed: true,
        },
        {
          localId: '2',
          name: 'B',
          price: '1',
          description: 'd',
          imageDataUrl: ONBOARDING_BROWSER_IMAGE_PLACEHOLDER,
          confirmed: true,
        },
      ],
      productDraft: { imageDataUrl: 'data:image/png;base64,BBB' },
    });
    assert.equal(diag.productCount, 2);
    assert.equal(diag.realImageCount, 1);
    assert.equal(diag.placeholderImageCount, 1);
    assert.equal(diag.draftImagePresent, true);
    assert.doesNotMatch(JSON.stringify(diag), /base64/);
  });
});