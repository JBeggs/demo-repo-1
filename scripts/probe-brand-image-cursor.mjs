#!/usr/bin/env node
/**
 * Live Cursor brand-image probe (requires CURSOR_API_KEY + CURSOR_BRAND_REPO_URL in env).
 * Usage: node scripts/probe-brand-image-cursor.mjs
 */
import {
  createCursorCloudAgent,
  fetchCursorRun,
  listCursorArtifacts,
  resolveCursorAgentRunId,
  cursorRunFinishedOk,
} from '../src/lib/server/cursor-cloud-agents.ts';
import {
  buildLogoPrompt,
  pickBrandImageArtifactPaths,
  brandRepoCreateLogFields,
} from '../src/lib/server/onboarding-brand-image-cursor.ts';
import { brandRepoUrl } from '../src/lib/server/onboarding-brand-repo.ts';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  if (!process.env.CURSOR_API_KEY?.trim()) {
    console.log('skip: CURSOR_API_KEY not set in this environment');
    process.exit(0);
  }
  const branch = (process.env.CURSOR_BRAND_REPO_BRANCH || 'main').trim();
  const fileStem = 'probe-shop-' + Date.now().toString(36).slice(-6);
  const prompt = buildLogoPrompt({
    businessName: 'Probe Shop',
    whatYouSell: 'test widgets',
    brandColor: '#4F46E5',
    fileStem,
    branch,
    ownerLogoNotes: 'minimal',
  });
  const repoUrl = brandRepoUrl();
  console.log('repo', brandRepoCreateLogFields());
  const launched = await createCursorCloudAgent({
    prompt,
    repoUrl,
    startingRef: branch,
    autoCreatePR: false,
  });
  const runId = await resolveCursorAgentRunId(launched.agentId, launched.runId);
  console.log('agent', launched.agentId, 'run', runId, 'model', launched.modelUsed);
  if (!launched.agentId || !runId) {
    throw new Error('missing agent or run id after create');
  }
  for (let i = 0; i < 40; i += 1) {
    const run = await fetchCursorRun(launched.agentId, runId);
    const st = (run.status || '').toUpperCase();
    console.log(`poll ${i + 1} status=${st}`);
    if (cursorRunFinishedOk(run.status)) {
      const items = await listCursorArtifacts(launched.agentId);
      const paths = pickBrandImageArtifactPaths(items, fileStem, 'logo');
      console.log(
        'artifacts',
        items.map((x) => x.path).slice(0, 8),
        'picked',
        paths
      );
      process.exit(paths.length ? 0 : 2);
    }
    if (st === 'FAILED' || st === 'ERROR' || st === 'CANCELLED') {
      console.error('run failed', run.error || run.result);
      process.exit(3);
    }
    await sleep(5000);
  }
  console.error('timed out waiting for cursor run');
  process.exit(4);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});