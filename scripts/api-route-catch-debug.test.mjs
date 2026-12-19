import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const API_ROOT = path.join(process.cwd(), 'src/app/api');

const DEBUG_HELPERS = [
  'attachOnboardingResponseMeta',
  'ownerRouteErrorResponse',
  'progressError',
  'apiRouteErrorResponse',
  'storeApiErrorResponse',
  'ownerAuthRequiredResponse',
  'aiAllowanceResponse',
  'onboardingGenerationErrorFromUnknown',
  'classifyBrandImageStatusError',
  'imageGenerationFailurePayload',
];

function listRouteFiles(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) listRouteFiles(full, acc);
    else if (name === 'route.ts') acc.push(full);
  }
  return acc;
}

function catchBlocks(src) {
  const blocks = [];
  const re = /catch\s*\(\s*(\w+)\s*\)\s*\{/g;
  let m;
  while ((m = re.exec(src))) {
    const start = m.index;
    let depth = 0;
    let i = src.indexOf('{', start);
    for (; i < src.length; i += 1) {
      if (src[i] === '{') depth += 1;
      if (src[i] === '}') {
        depth -= 1;
        if (depth === 0) {
          blocks.push(src.slice(start, i + 1));
          break;
        }
      }
    }
  }
  return blocks;
}

test('API route catch blocks surface debug via shared helpers', () => {
  const routes = listRouteFiles(API_ROOT);
  const offenders = [];
  for (const file of routes) {
    const rel = path.relative(process.cwd(), file);
    if (rel.includes('/test/e2e/')) continue;
    const src = readFileSync(file, 'utf8');
    if (!src.includes('catch (')) continue;
    const blocks = catchBlocks(src);
    for (const block of blocks) {
      if (!block.includes('NextResponse')) continue;
      if (DEBUG_HELPERS.some((h) => block.includes(h))) continue;
      if (block.includes('notFoundResponse')) continue;
      if (block.includes('return;') && !block.includes('NextResponse.json')) continue;
      offenders.push(`${rel}: ${block.split('\n')[0].trim()}`);
    }
  }
  assert.equal(
    offenders.length,
    0,
    `Routes with catch→NextResponse missing debug helpers:\n${offenders.join('\n')}`
  );
});