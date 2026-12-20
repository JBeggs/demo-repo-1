import assert from 'node:assert/strict';
import { describe, it, beforeEach, afterEach } from 'node:test';
import {
  onboardingDraftOnServerless,
  resolveOnboardingDraftPath,
} from './onboarding-draft-path';

describe('onboarding draft path', () => {
  let priorVercel: string | undefined;
  let priorOverride: string | undefined;

  beforeEach(() => {
    priorVercel = process.env.VERCEL;
    priorOverride = process.env.ONBOARDING_DRAFT_PATH;
    delete process.env.ONBOARDING_DRAFT_PATH;
  });

  afterEach(() => {
    if (priorVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = priorVercel;
    if (priorOverride === undefined) delete process.env.ONBOARDING_DRAFT_PATH;
    else process.env.ONBOARDING_DRAFT_PATH = priorOverride;
  });

  it('uses /tmp on Vercel', () => {
    process.env.VERCEL = '1';
    assert.ok(resolveOnboardingDraftPath().startsWith('/tmp/'));
    assert.equal(onboardingDraftOnServerless(), true);
  });
});