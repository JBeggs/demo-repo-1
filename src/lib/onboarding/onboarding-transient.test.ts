import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resetToLanguageStep } from './language-gate';
import { emptyOnboardingState } from './types';
import {
  clearTransientOnboardingState,
  initialOnboardingSessionToken,
  nextOnboardingSessionToken,
  shouldApplyOnboardingSession,
} from './onboarding-transient';

describe('onboarding transient state', () => {
  it('clears in-flight brand image and error fields', () => {
    const dirty = {
      ...emptyOnboardingState(),
      phase: 'logo' as const,
      pendingImageGeneration: 'logo' as const,
      brandImageGenerationStartedAt: Date.now(),
      brandImageCursorJob: {
        kind: 'logo' as const,
        agentId: 'a',
        runId: 'r',
        fileStem: 'x',
        modelUsed: 'm',
        startedAt: Date.now(),
        usageKey: 'k',
        consumptionId: 'c',
        backendCommitted: false,
      },
      imageGenerationError: { kind: 'logo' as const, code: 'image_timeout' as const },
      logoDescribeRegenerate: true,
      brandingStep: 'logo_describe' as const,
    };
    const clean = clearTransientOnboardingState(dirty);
    assert.equal(clean.pendingImageGeneration, undefined);
    assert.equal(clean.brandImageCursorJob, undefined);
    assert.equal(clean.brandImageGenerationStartedAt, undefined);
    assert.equal(clean.imageGenerationError, undefined);
    assert.equal(clean.logoDescribeRegenerate, undefined);
    assert.equal(clean.brandingStep, undefined);
  });

  it('reset to language drops transient image work', () => {
    const reset = resetToLanguageStep({
      ...emptyOnboardingState(),
      phase: 'logo',
      chatLanguage: 'en',
      pendingImageGeneration: 'banner',
      brandImageGenerationStartedAt: 1,
    });
    assert.equal(reset.state.phase, 'language');
    assert.equal(reset.state.chatLanguage, undefined);
    assert.equal(reset.state.pendingImageGeneration, undefined);
    assert.equal(reset.state.brandImageGenerationStartedAt, undefined);
  });

  it('session token ignores stale async handlers', () => {
    let session = initialOnboardingSessionToken();
    const started = session;
    session = nextOnboardingSessionToken(session);
    assert.ok(!shouldApplyOnboardingSession(started, session));
    assert.ok(shouldApplyOnboardingSession(session, session));
  });
});