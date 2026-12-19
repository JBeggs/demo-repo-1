import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const ROOTS = [
  path.join(process.cwd(), 'src/components'),
  path.join(process.cwd(), 'src/app'),
];

const FORBIDDEN =
  /\b(bg-white|text-gray-|bg-gray-|border-gray-|text-black|slate-\d|from-gray-|to-gray-|via-gray-)/;

const ACCOUNT_NAV_PATH = path.join(
  process.cwd(),
  'src/components/storefront/storefront-account-nav.tsx'
);

function walk(dir: string, out: string[]) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(tsx|jsx)$/.test(name)) out.push(full);
  }
}

describe('hardcoded color utility scan', () => {
  it('src/components and src/app avoid gray/white/slate palette classes', () => {
    const files: string[] = [];
    for (const root of ROOTS) walk(root, files);

    const violations: string[] = [];
    for (const file of files) {
      const lines = readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, i) => {
        if (line.includes('ui-styling-allow')) return;
        if (FORBIDDEN.test(line)) {
          violations.push(`${path.relative(process.cwd(), file)}:${i + 1}: ${line.trim()}`);
        }
      });
    }

    if (violations.length) {
      assert.fail(
        `Hard-coded color utilities found (use theme CSS variables). First issues:\n${violations.slice(0, 25).join('\n')}${violations.length > 25 ? `\n... and ${violations.length - 25} more` : ''}`
      );
    }
  });

  it('storefront account nav avoids text-white on the light header bar', () => {
    const lines = readFileSync(ACCOUNT_NAV_PATH, 'utf8').split('\n');
    const violations: string[] = [];
    lines.forEach((line, i) => {
      if (line.includes('ui-styling-allow')) return;
      if (/\btext-white\b/.test(line)) {
        violations.push(
          `src/components/storefront/storefront-account-nav.tsx:${i + 1}: ${line.trim()}`
        );
      }
    });
    if (violations.length) {
      assert.fail(
        `text-white on account nav clashes with the light header — use theme tokens.\n${violations.join('\n')}`
      );
    }
  });
});