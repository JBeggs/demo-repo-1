import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  activeBrandImageGenerationKind,
  brandImageGenerationInFlight,
  brandImageGenerationStartedAt,
  BRAND_IMAGE_SLOW_HINT_MS,
  clearBrandImageTransientsForKind,
  currentBrandingImageSlot,
  shouldShowBrandImageGenerationError,
} from './brand-image-generation';
import { emptyOnboardingState } from './types';
import { assistantMessage } from '@/lib/i18n/onboarding-assistant-copy';
import { brandImageGenerationPricingNote } from '@/lib/onboarding/brand-image-generation-billing';
import { readFileSync } from 'node:fs';

describe('brand image generation UX helpers', () => {
  it('detects pending logo generation', () => {
    const state = { ...emptyOnboardingState(), pendingImageGeneration: 'logo' as const };
    assert.equal(activeBrandImageGenerationKind(state), 'logo');
    assert.equal(brandImageGenerationInFlight(state), true);
  });

  it('hides logo errors during the banner branding step', () => {
    const state = {
      ...emptyOnboardingState(),
      phase: 'logo' as const,
      brandingStep: 'banner_intro' as const,
      imageGenerationError: { kind: 'logo' as const, code: 'image_run_failed' as const },
    };
    assert.equal(currentBrandingImageSlot(state), 'banner');
    assert.equal(shouldShowBrandImageGenerationError(state), false);
  });

  it('clears logo failure when moving on after upload', () => {
    const cleared = clearBrandImageTransientsForKind(
      {
        ...emptyOnboardingState(),
        phase: 'logo',
        pendingImageGeneration: 'logo',
        brandImageCursorJob: {
          kind: 'logo',
          agentId: 'a',
          runId: 'r',
          fileStem: 's',
          modelUsed: 'm',
          startedAt: 1,
          usageKey: 'k',
        },
        imageGenerationError: { kind: 'logo', code: 'image_run_failed' },
      },
      'logo'
    );
    assert.equal(cleared.imageGenerationError, undefined);
    assert.equal(cleared.pendingImageGeneration, undefined);
    assert.equal(cleared.brandImageCursorJob, undefined);
  });

  it('stops in-flight when an error is set', () => {
    const state = {
      ...emptyOnboardingState(),
      pendingImageGeneration: 'logo' as const,
      imageGenerationError: { kind: 'logo' as const, code: 'image_timeout' as const },
    };
    assert.equal(brandImageGenerationInFlight(state), false);
  });

  it('prefers cursor job timestamp', () => {
    const state = {
      ...emptyOnboardingState(),
      brandImageGenerationStartedAt: 1,
      brandImageCursorJob: {
        kind: 'logo' as const,
        agentId: 'a',
        runId: 'r',
        fileStem: 's',
        modelUsed: 'm',
        startedAt: 99,
        usageKey: 'u',
      },
    };
    assert.equal(brandImageGenerationStartedAt(state), 99);
  });

  it('exposes slow-hint timing without a client hard timeout', () => {
    const genSrc = readFileSync('src/lib/onboarding/brand-image-generation.ts', 'utf8');
    assert.equal(BRAND_IMAGE_SLOW_HINT_MS, 20_000);
    assert.ok(!genSrc.includes('BRAND_IMAGE_GENERATION_TIMEOUT_MS'));
    const hook = readFileSync(
      'src/lib/onboarding/use-onboarding-brand-image-generation.ts',
      'utf8'
    );
    assert.ok(!hook.includes('client_timeout'));
    assert.ok(!hook.includes('BRAND_IMAGE_GENERATION_TIMEOUT_MS'));
  });

  it('assistant wait copy precedes pricing note in logo generation turn', () => {
    const wait = assistantMessage('en', 'creatingImageOptions', { kind: 'logo' });
    const note = brandImageGenerationPricingNote('en', false);
    const combined = `${wait}\n\n${note}`;
    assert.ok(combined.startsWith('Generating your'));
    assert.ok(!wait.includes('up to a minute'));
    assert.ok(combined.indexOf(wait) < combined.indexOf(note));
    assert.ok(note.includes('first logo'));
  });

  it('onboarding app hides quick replies while brand images generate', () => {
    const src = readFileSync('src/components/onboarding/onboarding-app.tsx', 'utf8');
    assert.ok(src.includes('brandImageBusy'));
    assert.ok(src.includes('if (brandImageBusy) return []'));
    assert.ok(src.includes('Array.isArray(data.quickReplies)'));
    assert.ok(src.includes('useOnboardingBrandImageGeneration'));
    assert.ok(src.includes('shouldShowBrandImageGenerationError'));
  });

  it('brand image hook avoids aborting in-flight starts on effect cleanup', () => {
    const hook = readFileSync(
      'src/lib/onboarding/use-onboarding-brand-image-generation.ts',
      'utf8'
    );
    assert.ok(!hook.includes('AbortController'));
    assert.ok(hook.includes('stateForBrandImageStartRequest'));
    assert.ok(hook.includes('stateForBrandImageStatusRequest'));
    assert.ok(hook.includes('visibilitychange'));
    assert.ok(hook.includes('readBrandImageCursorJob'));
  });

  it('exposes brand image health route and gated debug error toggle in UI', () => {
    const health = readFileSync(
      'src/app/api/onboarding/brand-image/health/route.ts',
      'utf8'
    );
    const ui = readFileSync(
      'src/components/onboarding/onboarding-image-generation-error.tsx',
      'utf8'
    );
    assert.ok(health.includes('getBrandImageHealthReport'));
    assert.ok(ui.includes('OnboardingDebugErrorToggle'));
    assert.ok(ui.includes('showDebugErrors'));
  });

  it('status handler polls Cursor only (no direct image API)', () => {
    const handler = readFileSync('src/lib/server/brand-image-status-handler.ts', 'utf8');
    assert.ok(handler.includes('pollOnboardingBrandImageCursorJob'));
    assert.ok(!handler.includes('generateBrandImagesViaDirectApi'));
    assert.ok(!handler.includes('directImageApiFallbackEnabled'));
  });

  it('generate-images route is Cursor-only with client status polling', () => {
    const post = readFileSync('src/app/api/onboarding/generate-images/route.ts', 'utf8');
    const status = readFileSync('src/app/api/onboarding/generate-images/status/route.ts', 'utf8');
    const hook = readFileSync(
      'src/lib/onboarding/use-onboarding-brand-image-generation.ts',
      'utf8'
    );
    assert.ok(post.includes('export const maxDuration'));
    assert.ok(status.includes('export const maxDuration'));
    assert.ok(post.includes('startOnboardingBrandImageCursorJob'));
    assert.ok(!post.includes('directImageApiFallbackEnabled'));
    assert.ok(!post.includes('generateBrandImagesViaDirectApi'));
    assert.ok(!post.includes('after('));
    assert.ok(!post.includes('runBrandImageCursorJobToCache'));
    assert.ok(!hook.includes('BRAND_IMAGE_POLL_MAX_FAILURES'));
    assert.ok(!hook.includes("code: 'poll_fail'"));
  });
});