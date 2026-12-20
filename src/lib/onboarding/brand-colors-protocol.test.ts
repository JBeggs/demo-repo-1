import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { emptyOnboardingState } from './types';
import {
  stateAtBrandColorsPhase,
  stateAtLayoutPhase,
} from './onboarding-test-fixtures';
import {
  applyBrandColorsFromMessage,
  BRAND_COLORS_CONTINUE,
  BRAND_COLORS_UNDO,
  LAYOUT_CONTINUE,
  isBrandColorProtocolMessage,
  isOnboardingProtocolMessage,
  shouldShowBrandColorsUi,
} from './brand-colors-protocol';
import { sanitizeMessagesForServer } from './onboarding-chat-sanitize';

describe('brand colours protocol', () => {
  it('keeps protocol tokens intact through server message sanitize', () => {
    const state = stateAtBrandColorsPhase('en');
    const messages = [
      {
        id: '1',
        role: 'user' as const,
        content: BRAND_COLORS_CONTINUE,
        createdAt: 1,
      },
    ];
    assert.equal(isOnboardingProtocolMessage(BRAND_COLORS_CONTINUE), true);
    const sanitized = sanitizeMessagesForServer(messages, state);
    const user = sanitized.find((m) => m.role === 'user');
    assert.equal(user?.content, BRAND_COLORS_CONTINUE);
  });
  it('parses palette and explicit apply messages', () => {
    const fromPalette = applyBrandColorsFromMessage('palette:forest', emptyOnboardingState());
    assert.equal(fromPalette?.brandColor, '#047857');
    assert.equal(fromPalette?.secondaryColor, '#34D399');
    const explicit = applyBrandColorsFromMessage(
      'brand_colors:apply:#112233:#445566',
      emptyOnboardingState()
    );
    assert.equal(explicit?.brandColor, '#112233');
    assert.equal(explicit?.secondaryColor, '#445566');
  });

  it('confirms colours without advancing to logo until continue', () => {
    const state = stateAtBrandColorsPhase('af');
    const apply = runScriptedOnboardingTurn(
      [{ id: '1', role: 'user', content: 'palette:indigo', createdAt: 1 }],
      state
    );
    assert.equal(apply.state.phase, 'brand_colors');
    assert.equal(apply.state.brandColorsConfirmed, true);
    assert.equal(apply.state.brandColor, '#4F46E5');

    const next = runScriptedOnboardingTurn(
      [{ id: '2', role: 'user', content: BRAND_COLORS_CONTINUE, createdAt: 2 }],
      apply.state
    );
    assert.equal(next.state.phase, 'logo');
  });

  it('undo restores previous colours', () => {
    const state = {
      ...stateAtBrandColorsPhase('en'),
      brandColor: '#059669',
      secondaryColor: '#34D399',
      selectedPaletteId: 'forest',
      brandColorsConfirmed: true,
      brandColorUndo: { primary: '#4F46E5', accent: '#818CF8', paletteId: 'indigo' },
    };
    const undone = runScriptedOnboardingTurn(
      [{ id: '1', role: 'user', content: BRAND_COLORS_UNDO, createdAt: 1 }],
      state
    );
    assert.equal(undone.state.brandColor, '#4F46E5');
    assert.equal(undone.state.brandColorsConfirmed, false);
  });

  it('layout apply waits for continue', () => {
    const state = stateAtLayoutPhase('zu');
    const applied = runScriptedOnboardingTurn(
      [
        {
          id: '1',
          role: 'user',
          content: 'layout:classic;header=balanced;footer=standard',
          createdAt: 1,
        },
      ],
      state
    );
    assert.equal(applied.state.phase, 'layout');
    assert.equal(applied.state.layoutConfirmed, true);
    assert.equal(applied.state.layout, 'classic');

    const next = runScriptedOnboardingTurn(
      [{ id: '2', role: 'user', content: LAYOUT_CONTINUE, createdAt: 2 }],
      applied.state
    );
    assert.notEqual(next.state.phase, 'layout');
    assert.ok(next.state.layout === 'classic');
  });

  it('hides colour UI after logo branding begins', () => {
    const colors = stateAtBrandColorsPhase('en');
    assert.equal(shouldShowBrandColorsUi(colors), true);
    const onBanner = {
      ...stateAtLayoutPhase('en'),
      phase: 'logo' as const,
      brandingStep: 'banner_intro' as const,
      layoutConfirmed: false,
      layout: undefined,
    };
    assert.equal(shouldShowBrandColorsUi(onBanner), false);
    assert.equal(isBrandColorProtocolMessage('palette:rose'), true);
  });
});