import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { countRecordsInWindow, OWNER_STATS_WINDOW_MS } from './owner-seven-day-stats';

describe('owner seven day stats', () => {
  it('counts only records inside the window', () => {
    const now = Date.now();
    const recent = new Date(now - 2 * 86400000).toISOString();
    const old = new Date(now - 10 * 86400000).toISOString();
    assert.equal(
      countRecordsInWindow([{ createdAt: recent }, { createdAt: old }], OWNER_STATS_WINDOW_MS),
      1
    );
  });
});