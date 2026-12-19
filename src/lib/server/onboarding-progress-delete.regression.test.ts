import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/** Regression: setting cookies on NextResponse after cookies() read throws on App Router (Vercel). */
describe('onboarding progress DELETE cookie handling', () => {
  it('uses cookies().set on the request cookie jar, not NextResponse.cookies', () => {
    const src = readFileSync('src/app/api/onboarding/progress/route.ts', 'utf8');
    const deleteSection = src.slice(src.indexOf('export async function DELETE'));
    assert.match(deleteSection, /const jar = await cookies\(\)/);
    assert.match(deleteSection, /jar\.set\(ONBOARDING_AI_COOKIE/);
    assert.doesNotMatch(deleteSection, /NextResponse\.json\([\s\S]*?\.cookies\.set/);
  });
});