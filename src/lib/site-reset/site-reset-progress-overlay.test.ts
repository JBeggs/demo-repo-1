import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { shouldShowResetProgressOverlayForStatus } from './site-reset-progress-overlay';

describe('site reset progress overlay policy', () => {
  it('does not open overlay for stuck error on status read', () => {
    assert.equal(shouldShowResetProgressOverlayForStatus(false, true, 'error', 'failed'), false);
    assert.equal(shouldShowResetProgressOverlayForStatus(false, true, 'error'), false);
    assert.equal(shouldShowResetProgressOverlayForStatus(false, false, 'error', 'failed'), false);
  });

  it('opens overlay for errors during an active reset in this tab', () => {
    assert.equal(shouldShowResetProgressOverlayForStatus(true, true, 'error', 'failed'), true);
    assert.equal(shouldShowResetProgressOverlayForStatus(true, false, undefined, undefined), true);
  });

  it('opens overlay while executing or approved', () => {
    assert.equal(shouldShowResetProgressOverlayForStatus(false, true, 'executing'), true);
    assert.equal(shouldShowResetProgressOverlayForStatus(false, true, 'approved'), true);
  });
});