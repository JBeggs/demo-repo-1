import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

describe('terminal log panel site reset', () => {
  it('renders SiteResetControl in the chat footer when the site is launched', () => {
    const src = readFileSync('src/components/onboarding/onboarding-terminal-log-panel.tsx', 'utf8');
    assert.match(src, /SiteResetControl/);
    assert.match(src, /variant="terminal"/);
    assert.match(src, /siteLaunched\s*\?/);
    assert.match(src, /chatLang/);
  });

  it('uses terminal monochrome styling and min-h-11 tap targets', () => {
    const src = readFileSync('src/components/onboarding/site-reset-control.tsx', 'utf8');
    assert.match(src, /variant\?: 'default' \| 'terminal'/);
    assert.match(src, /site-reset-control-terminal/);
    assert.match(src, /min-h-11/);
    assert.match(src, /--terminal-border/);
  });
});

describe('terminal log panel clone affordance', () => {
  it('exposes Clone a site on narrow and desktop in the chat log panel', () => {
    const src = readFileSync('src/components/onboarding/onboarding-terminal-log-panel.tsx', 'utf8');
    assert.match(src, /data-testid="onboarding-clone-site-mobile"/);
    assert.match(src, /data-testid="onboarding-clone-site"/);
    assert.match(src, /sm:inline-flex/);
    assert.match(src, /showCloneSite\s*&&\s*onCloneSite/);
  });

  it('review panel footer exposes Clone a site next to launch', () => {
    const src = readFileSync('src/components/onboarding/onboarding-review-panel.tsx', 'utf8');
    assert.match(src, /data-testid="onboarding-review-clone-site"/);
    assert.match(src, /showCloneSite\s*&&\s*onCloneSite/);
  });
});

describe('onboarding entry skips first-visit walkthrough', () => {
  it('lands on the wizard on first visit', () => {
    const src = readFileSync('src/components/onboarding/onboarding-entry.tsx', 'utf8');
    assert.match(src, /setView\(\{ kind: 'wizard' \}\)/);
    assert.doesNotMatch(src, /kind: 'walkthrough', mode: 'first-visit'/);
  });
});