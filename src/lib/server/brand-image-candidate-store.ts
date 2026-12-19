import { mkdir, readFile, writeFile, rm } from 'fs/promises';
import path from 'path';
import { serverWritablePath } from './server-writable-path';
import { randomUUID } from 'crypto';
import type { OnboardingBrandImageCursorJob } from './onboarding-brand-image-cursor';

export type BrandImageCandidateSetMeta = {
  kind: 'logo' | 'banner';
  createdAt: string;
  count: number;
  job?: Pick<
    OnboardingBrandImageCursorJob,
    'agentId' | 'runId' | 'fileStem' | 'kind'
  >;
};

export function resolveBrandImageCandidatesRoot(): string {
  const override = process.env.BRAND_IMAGE_CANDIDATES_PATH?.trim();
  if (override) return override;
  return serverWritablePath('.data', 'brand-image-candidates');
}

function setDir(setId: string): string {
  const safe = setId.replace(/[^a-zA-Z0-9_-]/g, '');
  return path.join(/* turbopackIgnore: true */ resolveBrandImageCandidatesRoot(), safe);
}

export async function createBrandImageCandidateSetId(): Promise<string> {
  return randomUUID().replace(/-/g, '').slice(0, 20);
}

export async function writeBrandImageCandidateSet(params: {
  setId: string;
  meta: BrandImageCandidateSetMeta;
  fullBuffers: Buffer[];
  thumbBuffers: Buffer[];
}): Promise<void> {
  const dir = setDir(params.setId);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'meta.json'), JSON.stringify(params.meta), 'utf8');
  for (let i = 0; i < params.fullBuffers.length; i += 1) {
    await writeFile(path.join(dir, `full-${i}.bin`), params.fullBuffers[i]);
    await writeFile(path.join(dir, `thumb-${i}.webp`), params.thumbBuffers[i]);
  }
}

export async function readBrandImageCandidateMeta(
  setId: string
): Promise<BrandImageCandidateSetMeta | null> {
  try {
    const raw = await readFile(path.join(setDir(setId), 'meta.json'), 'utf8');
    return JSON.parse(raw) as BrandImageCandidateSetMeta;
  } catch {
    return null;
  }
}

export async function readBrandImageCandidateBytes(
  setId: string,
  index: number,
  variant: 'thumb' | 'full'
): Promise<Buffer | null> {
  const ext = variant === 'thumb' ? 'webp' : 'bin';
  const prefix = variant === 'thumb' ? 'thumb' : 'full';
  try {
    return await readFile(path.join(setDir(setId), `${prefix}-${index}.${ext}`));
  } catch {
    return null;
  }
}

export async function deleteBrandImageCandidateSet(setId: string): Promise<void> {
  try {
    await rm(setDir(setId), { recursive: true, force: true });
  } catch {
    // ignore
  }
}