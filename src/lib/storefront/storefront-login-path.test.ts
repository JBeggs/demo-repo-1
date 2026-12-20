import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { BUILTIN_STOREFRONT_AUTH } from './builtin-storefront';

const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
const SRC_ROOT = path.join(REPO_ROOT, 'src');

/** Files that may mention `/account/login` only for legacy redirect or next= normalization. */
const ALLOWLIST = new Set([
  path.join(SRC_ROOT, 'app/account/login/page.tsx'),
  path.join(SRC_ROOT, 'lib/storefront/storefront-post-auth.ts'),
  path.join(SRC_ROOT, 'lib/storefront/storefront-login-path.test.ts'),
]);

const FORBIDDEN = /\/account\/login/;

function walk(dir: string, files: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (name === 'node_modules' || name === '.next') continue;
      walk(full, files);
    } else if (/\.(ts|tsx|js|jsx|mjs)$/.test(name)) {
      files.push(full);
    }
  }
  return files;
}

describe('canonical storefront login path', () => {
  it('BUILTIN_STOREFRONT_AUTH points at /login', () => {
    assert.equal(BUILTIN_STOREFRONT_AUTH.customerLogin, '/login');
    assert.match(BUILTIN_STOREFRONT_AUTH.ownerLogin, /^\/login\?/);
    assert.match(BUILTIN_STOREFRONT_AUTH.checkoutLogin, /^\/login\?/);
  });

  it('no source file links to /account/login except allowlisted legacy handlers', () => {
    const violations: string[] = [];
    for (const file of walk(SRC_ROOT)) {
      if (ALLOWLIST.has(file)) continue;
      const text = readFileSync(file, 'utf8');
      if (FORBIDDEN.test(text)) {
        violations.push(path.relative(REPO_ROOT, file));
      }
    }
    assert.deepEqual(
      violations,
      [],
      violations.length ? `Use /login instead: ${violations.join(', ')}` : undefined
    );
  });
});