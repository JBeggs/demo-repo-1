import assert from 'node:assert/strict';
import { describe, it, beforeEach, afterEach } from 'node:test';
import { mkdtemp, rm } from 'fs/promises';
import path from 'path';
import os from 'os';
import { readBrandImageJobCache, writeBrandImageJobCache } from './brand-image-job-result-store';
import { readFileSync } from 'node:fs';

describe('brand image job cache', () => {
  let tmpDir: string;
  let prior: string | undefined;

  beforeEach(async () => {
    tmpDir = await mkdtemp(path.join(os.tmpdir(), 'brand-job-cache-'));
    prior = process.env.BRAND_IMAGE_JOB_CACHE_PATH;
    process.env.BRAND_IMAGE_JOB_CACHE_PATH = tmpDir;
  });

  afterEach(async () => {
    if (prior === undefined) delete process.env.BRAND_IMAGE_JOB_CACHE_PATH;
    else process.env.BRAND_IMAGE_JOB_CACHE_PATH = prior;
    await rm(tmpDir, { recursive: true, force: true });
  });

  it('round-trips done cache entry', async () => {
    const job = {
      agentId: 'agent-1',
      runId: 'run-1',
      kind: 'logo' as const,
      fileStem: 'x',
      modelUsed: 'm',
      startedAt: Date.now(),
      usageKey: 'u1',
    };
    await writeBrandImageJobCache(job, {
      status: 'done',
      updatedAt: new Date().toISOString(),
      imageDataUrls: ['data:image/png;base64,AA'],
      previewUrls: ['data:image/webp;base64,BB'],
      fullUrls: ['/api/x'],
      fullSizes: [{ width: 2560, height: 1024 }],
      setId: 'set1',
    });
    const loaded = await readBrandImageJobCache(job);
    assert.equal(loaded?.status, 'done');
    if (loaded?.status === 'done') {
      assert.equal(loaded.setId, 'set1');
    }
  });

  it('does not enforce an artificial server client-wait cutoff', () => {
    const storeSrc = readFileSync('src/lib/server/brand-image-job-result-store.ts', 'utf8');
    const handlerSrc = readFileSync('src/lib/server/brand-image-status-handler.ts', 'utf8');
    assert.ok(!storeSrc.includes('BRAND_IMAGE_CLIENT_WAIT_MS'));
    assert.ok(!handlerSrc.includes('brandImageJobPastClientWait'));
  });
});