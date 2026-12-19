#!/usr/bin/env node
/**
 * Production-like verification: build, start next on :3012, hit real 3pillars for proxy routes.
 * Run from repo root: node scripts/run-vercel-verify.mjs
 */
import { spawn } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const ROOT = process.cwd();
const PORT = 3012;
const base = `http://127.0.0.1:${PORT}`;

const results = [];

async function fetchJson(url, init) {
  const res = await fetch(url, init);
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

function record(flow, pass, detail) {
  results.push({ flow, pass, detail });
}

async function main() {
  copyFileSync(
    path.join(ROOT, 'e2e/fixtures/site-config.json'),
    path.join(ROOT, 'site-config.json')
  );

  const env = {
    ...process.env,
    NODE_ENV: 'production',
    VERCEL: '1',
    MOCK_API: 'false',
    NEXT_PUBLIC_MOCK_API: 'false',
    AI_USAGE_BACKEND: 'true',
    SHOW_DEBUG_ERRORS: 'true',
    NEXT_PUBLIC_API_URL: 'https://3pillars.pythonanywhere.com/api',
    AI_API_KEY: process.env.AI_API_KEY || 'e2e-invalid-ai-key',
    AI_BASE_URL: process.env.AI_BASE_URL || 'http://127.0.0.1:59247/unreachable',
  };

  console.log('[verify] npm run build');
  await run('npm', ['run', 'build'], { cwd: ROOT, env });

  if (process.env.VERCEL_VERIFY_SKIP_READONLY !== '1') {
    console.log('[verify] read-only source dirs for post-build fs check');
    for (const rel of ['src', 'public', 'e2e', 'docs']) {
      const target = path.join(ROOT, rel);
      if (existsSync(target)) chmodSync(target, 0o555);
    }
  }

  const server = spawn('npm', ['start', '--', '-p', String(PORT)], {
    cwd: ROOT,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: true,
  });
  const stopServer = () => {
    try {
      process.kill(-server.pid, 'SIGTERM');
    } catch (err) {
      console.error('[verify] could not stop server process group', err);
    }
  };
  let ready = false;
  server.stdout.on('data', (chunk) => {
    if (String(chunk).includes('Ready')) ready = true;
  });
  for (let i = 0; i < 120; i += 1) {
    if (ready) break;
    try {
      const ping = await fetch(`${base}/`);
      if (ping.ok || ping.status === 307) {
        ready = true;
        break;
      }
    } catch {
      // wait
    }
    await sleep(500);
  }
  if (!ready) {
    stopServer();
    throw new Error('Server did not become ready');
  }

  try {
    const avail = await fetchJson(`${base}/api/onboarding/check-availability`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'email', value: 'verify@example.com' }),
    });
    record(
      'check-availability (real backend)',
      avail.status === 200 && avail.body?.ok === true,
      `${avail.status} ${JSON.stringify(avail.body).slice(0, 200)}`
    );

    const ai = await fetchJson(`${base}/api/ai/usage`);
    record(
      'GET /api/ai/usage (backend session)',
      ai.status === 200 && ai.body?.available === true,
      `${ai.status} ${JSON.stringify(ai.body).slice(0, 200)}`
    );

    const seo = await fetchJson(`${base}/api/owner/seo/suggest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pageId: 'home' }),
    });
    record(
      'POST /api/owner/seo/suggest unauthenticated',
      seo.status === 401 || seo.status === 403,
      `${seo.status} ${JSON.stringify(seo.body).slice(0, 200)}`
    );

    const progressDel = await fetchJson(`${base}/api/onboarding/progress`, { method: 'DELETE' });
    record(
      'DELETE /api/onboarding/progress (launched, no auth)',
      progressDel.status === 403 && progressDel.body?.code,
      `${progressDel.status} ${JSON.stringify(progressDel.body).slice(0, 240)}`
    );
    const dbg = progressDel.body?.debugError?.message;
    // News force-error e2e helper must be unusable in a production-like (VERCEL=1, MOCK_API=false) run.
    const arm = await fetch(`${base}/api/test/e2e/news-list-force-error`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: 'e2e_news_list_force=500',
      },
      body: JSON.stringify({ status: 500 }),
    });
    const articlesProbe = await fetch(`${base}/api/news/search?q=council`, {
      headers: { Cookie: 'e2e_news_list_force=500' },
    });
    const articlesText = await articlesProbe.text();
    record(
      'news force-error e2e helper is off (POST arm -> 404, forced cookie ignored)',
      arm.status === 404 && !articlesText.includes('Backend returned 500 for /news/articles/'),
      `arm POST ${arm.status}; search ${articlesProbe.status} ${articlesText.slice(0, 160)}`
    );

    record(
      'DELETE debugError not user copy',
      Boolean(dbg) && dbg !== progressDel.body?.error,
      dbg || '(missing debugError)'
    );
  } finally {
    stopServer();
  }

  console.log('\n| Flow | Pass | Response |');
  console.log('| --- | --- | --- |');
  for (const r of results) {
    console.log(`| ${r.flow} | ${r.pass ? 'PASS' : 'FAIL'} | ${r.detail.replace(/\|/g, '\\|')} |`);
  }
  const failed = results.filter((r) => !r.pass).length;
  process.exit(failed ? 1 : 0);
}

function run(cmd, args, opts) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { ...opts, stdio: 'inherit' });
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exit ${code}`))));
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});