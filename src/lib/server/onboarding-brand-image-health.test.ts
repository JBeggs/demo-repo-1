import assert from 'node:assert/strict';
import { describe, it, beforeEach, afterEach } from 'node:test';
import { getBrandImageHealthReport } from './onboarding-brand-image-health';

describe('getBrandImageHealthReport', () => {
  const env = process.env;

  beforeEach(() => {
    process.env = { ...env };
    delete process.env.CURSOR_API_KEY;
    delete process.env.AI_API_KEY;
    delete process.env.AI_IMAGE_MODEL;
    delete process.env.MOCK_API;
    delete process.env.NEXT_PUBLIC_MOCK_API;
  });

  afterEach(() => {
    process.env = env;
  });

  it('never includes secret values', () => {
    process.env.CURSOR_API_KEY = 'sk-secret-test';
    const report = getBrandImageHealthReport();
    const json = JSON.stringify(report);
    assert.equal(json.includes('sk-secret'), false);
    assert.equal(report.env.CURSOR_API_KEY, true);
  });

  it('reports missing providers when env empty', () => {
    const report = getBrandImageHealthReport();
    assert.equal(report.ok, false);
    assert.equal(report.capabilities.brandImageGeneration, false);
    assert.equal(report.env.CURSOR_API_KEY, false);
  });

  it('ok when cursor key present', () => {
    process.env.CURSOR_API_KEY = 'x';
    const report = getBrandImageHealthReport();
    assert.equal(report.ok, true);
    assert.equal(report.capabilities.cursorAgent, true);
  });
});