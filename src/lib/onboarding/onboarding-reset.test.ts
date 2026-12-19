import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ONBOARDING_LOCAL_STORAGE_KEYS,
  SUPERUSER_START_OVER_CONFIRM_EN,
  buildFreshOnboardingBootstrap,
} from './onboarding-reset';
import { countAssistantOpenings } from './onboarding-chat-sanitize';
import { brandImageGenerationInFlight } from './brand-image-generation';

describe('onboarding start over reset', () => {
  it('includes current and legacy localStorage keys', () => {
    assert.ok(ONBOARDING_LOCAL_STORAGE_KEYS.includes('sitebuilder_onboarding_progress_v1'));
    assert.ok(ONBOARDING_LOCAL_STORAGE_KEYS.includes('sitebuilder_launch_state'));
  });

  it('superuser confirm mentions draft-only reset', () => {
    assert.match(SUPERUSER_START_OVER_CONFIRM_EN, /onboarding answers/i);
    assert.match(SUPERUSER_START_OVER_CONFIRM_EN, /not deleted/i);
  });

  it('fresh bootstrap is language-first with a single greeting', () => {
    const fresh = buildFreshOnboardingBootstrap();
    assert.equal(fresh.state.phase, 'language');
    assert.equal(fresh.messages.length, 1);
    assert.equal(countAssistantOpenings(fresh.messages), 1);
    assert.ok(fresh.messages[0].content.includes('Which language'));
    assert.ok(fresh.quickReplies.length > 0);
    assert.ok(!brandImageGenerationInFlight(fresh.state));
  });
});