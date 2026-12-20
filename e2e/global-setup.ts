import { copyFileSync, existsSync, mkdirSync, unlinkSync, writeFileSync } from 'fs';
import os from 'os';
import path from 'path';

const root = path.join(__dirname, '..');
const fixture = path.join(__dirname, 'fixtures', 'site-config.json');
const target = path.join(root, 'site-config.json');

export default function globalSetup() {
  copyFileSync(fixture, target);
  for (const file of [
    path.join(os.tmpdir(), 'site-builder-writable', '.data', 'e2e-news-list-force-status.json'),
    path.join(root, '.data', 'e2e-news-list-force-status.json'),
  ]) {
    try {
      unlinkSync(file);
    } catch {
      // already clear
    }
  }
  const artifacts =
    process.env.E2E_ARTIFACTS_DIR || path.join(root, 'e2e-artifacts');
  if (!existsSync(artifacts)) mkdirSync(artifacts, { recursive: true });
  if (!existsSync(path.join(artifacts, 'e2e-screenshots'))) {
    mkdirSync(path.join(artifacts, 'e2e-screenshots'), { recursive: true });
  }
  writeFileSync(path.join(root, 'e2e/.last-global-setup'), new Date().toISOString());
}