import assert from 'node:assert/strict';
import { describe, it, beforeEach } from 'node:test';
import {
  SITE_RESET_STUCK_PUBLISHED_USER_MESSAGE,
  siteResetStuckPublishedDebugMessage,
  siteResetStuckPublishedStatusBody,
} from './site-reset-stuck-published';

describe('site reset stuck published status', () => {
  beforeEach(() => {
    delete process.env.SHOW_DEBUG_ERRORS;
  });

  it('omits debugError when SHOW_DEBUG_ERRORS is off', () => {
    const body = siteResetStuckPublishedStatusBody('task-abc', false);
    assert.equal(body.phase, 'error');
    assert.equal(body.message, SITE_RESET_STUCK_PUBLISHED_USER_MESSAGE);
    assert.equal(body.showDebugErrors, false);
    assert.equal(body.debugError, undefined);
  });

  it('includes technical reason when SHOW_DEBUG_ERRORS is on', () => {
    process.env.SHOW_DEBUG_ERRORS = 'true';
    const body = siteResetStuckPublishedStatusBody('task-abc', true);
    assert.equal(body.showDebugErrors, true);
    assert.match(body.debugError?.message ?? '', /alreadyApplied=true/);
    assert.ok(body.debugError?.message?.includes(siteResetStuckPublishedDebugMessage('task-abc')));
    assert.notEqual(body.debugError?.message, body.message);
  });
});