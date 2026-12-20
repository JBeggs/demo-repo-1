import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  isThemePreference,
  readThemePreferenceFromStorage,
  resolveDarkMode,
  resolveDarkModeFromStorage,
} from './constants';

describe('theme preference', () => {
  it('respects explicit light and dark in legacy resolveDarkMode', () => {
    assert.equal(resolveDarkMode('light'), false);
    assert.equal(resolveDarkMode('dark'), true);
  });

  it('readThemePreferenceFromStorage ignores system and unknown values', () => {
    assert.equal(readThemePreferenceFromStorage('light'), 'light');
    assert.equal(readThemePreferenceFromStorage('dark'), 'dark');
    assert.equal(readThemePreferenceFromStorage('system'), null);
    assert.equal(readThemePreferenceFromStorage(null), null);
    assert.equal(readThemePreferenceFromStorage('invalid'), null);
  });

  it('isThemePreference narrows stored values', () => {
    assert.ok(isThemePreference('light'));
    assert.ok(isThemePreference('dark'));
    assert.ok(!isThemePreference('system'));
  });

  it('resolveDarkModeFromStorage uses explicit light and dark', () => {
    assert.equal(resolveDarkModeFromStorage('light'), false);
    assert.equal(resolveDarkModeFromStorage('dark'), true);
  });
});