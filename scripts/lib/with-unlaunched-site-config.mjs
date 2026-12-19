import { copyFileSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';

const ROOT_CONFIG = path.join(process.cwd(), 'site-config.json');
const UNLAUNCHED = path.join(process.cwd(), 'e2e/fixtures/site-config-unlaunched.json');

/** Dev Playwright checks need `configured: false` so `/` renders onboarding. */
export async function withUnlaunchedSiteConfig(run) {
  let backup;
  try {
    backup = readFileSync(ROOT_CONFIG, 'utf8');
  } catch {
    backup = readFileSync(UNLAUNCHED, 'utf8');
  }
  copyFileSync(UNLAUNCHED, ROOT_CONFIG);
  try {
    await run();
  } finally {
    writeFileSync(ROOT_CONFIG, backup);
  }
}