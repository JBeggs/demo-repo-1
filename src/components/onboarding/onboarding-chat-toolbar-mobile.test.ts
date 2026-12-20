import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

describe('OnboardingChatToolbar mobile clone affordance', () => {
  it('exposes Clone a site on narrow viewports with a dedicated mobile control', () => {
    const src = readFileSync('src/components/onboarding/onboarding-chat-toolbar.tsx', 'utf8');
    assert.match(src, /data-testid="onboarding-clone-site-mobile"[\s\S]*sm:hidden/);
    assert.match(src, /data-testid="onboarding-clone-site"[\s\S]*hidden[\s\S]*sm:inline-flex/);
    assert.doesNotMatch(
      src,
      /onCloneSite[\s\S]*className="hidden min-h-11 whitespace-nowrap gap-1\.5 text-xs sm:inline-flex"(?![\s\S]*onboarding-clone-site-mobile)/
    );
  });
});