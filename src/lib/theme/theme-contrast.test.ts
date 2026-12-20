import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { contrastRatio, meetsWcagAaText, meetsWcagAaUi } from './contrast';
import { DARK_THEME_TOKENS, LIGHT_THEME_TOKENS } from './dark-palette';

describe('theme contrast tokens', () => {
  it('light body text meets WCAG AA', () => {
    assert.ok(
      meetsWcagAaText(LIGHT_THEME_TOKENS.foreground, LIGHT_THEME_TOKENS.background)
    );
    assert.ok(meetsWcagAaText(LIGHT_THEME_TOKENS.muted, LIGHT_THEME_TOKENS.surface));
  });

  it('dark body text meets WCAG AA', () => {
    assert.ok(
      meetsWcagAaText(DARK_THEME_TOKENS.foreground, DARK_THEME_TOKENS.background)
    );
    assert.ok(meetsWcagAaText(DARK_THEME_TOKENS.muted, DARK_THEME_TOKENS.surface));
    assert.ok(
      meetsWcagAaText(DARK_THEME_TOKENS.muted, DARK_THEME_TOKENS.surfaceElevated)
    );
  });

  it('dark borders meet WCAG UI contrast', () => {
    assert.ok(meetsWcagAaUi(DARK_THEME_TOKENS.border, DARK_THEME_TOKENS.background));
    assert.ok(meetsWcagAaUi(DARK_THEME_TOKENS.border, DARK_THEME_TOKENS.surface));
  });

  it('accent on dark soft surface is readable for large text', () => {
    const ratio = contrastRatio(DARK_THEME_TOKENS.accent, DARK_THEME_TOKENS.surface);
    assert.ok(ratio != null && ratio >= 3);
  });
});