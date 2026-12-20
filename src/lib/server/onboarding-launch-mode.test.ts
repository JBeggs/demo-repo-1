import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  onboardingLaunchRequestPlan,
  OWNER_SIGN_IN_REQUIRED_CODE,
  WRONG_ACCOUNT_LAUNCH_CODE,
} from '../onboarding/onboarding-launch-client';

describe('onboardingLaunchRequestPlan', () => {
  it('first setup always POST without session headers even when admin is signed in', () => {
    const plan = onboardingLaunchRequestPlan('first_setup', true);
    assert.equal(plan.method, 'POST');
    assert.equal(plan.attachSessionHeaders, false);
    assert.equal(plan.blocked, false);
  });

  it('owner republish PATCH with session headers when signed in', () => {
    const plan = onboardingLaunchRequestPlan('owner_republish', true);
    assert.equal(plan.method, 'PATCH');
    assert.equal(plan.attachSessionHeaders, true);
    assert.equal(plan.blocked, false);
  });

  it('wrong account blocks launch', () => {
    const plan = onboardingLaunchRequestPlan('wrong_account', true);
    assert.equal(plan.blocked, true);
    assert.equal(plan.errorCode, WRONG_ACCOUNT_LAUNCH_CODE);
    assert.equal(plan.attachSessionHeaders, false);
  });

  it('existing site without session blocks until owner signs in', () => {
    const plan = onboardingLaunchRequestPlan('owner_sign_in_required', false);
    assert.equal(plan.blocked, true);
    assert.equal(plan.errorCode, OWNER_SIGN_IN_REQUIRED_CODE);
  });
});