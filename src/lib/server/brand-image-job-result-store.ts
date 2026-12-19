import { mkdir, readFile, writeFile, rm } from 'fs/promises';
import path from 'path';
import { serverWritablePath } from './server-writable-path';
import type { AiImageErrorCode } from './ai-image-errors';
import type { OnboardingState } from '@/lib/onboarding/types';
import { brandImageJobLogId, type OnboardingBrandImageCursorJob } from './onboarding-brand-image-cursor';

export type BrandImageJobCacheDone = {
  status: 'done';
  updatedAt: string;
  imageDataUrls: string[];
  previewUrls: string[];
  fullUrls: string[];
  /** Pixel size of each full image (what the user gets). */
  fullSizes: { width: number; height: number }[];
  setId: string;
  /** Billing already committed for this agent run (parallel status polls). */
  usageCommitted?: boolean;
};

export type BrandImageJobCacheFailed = {
  status: 'failed';
  updatedAt: string;
  errorCode: AiImageErrorCode;
  message?: string;
};

export type BrandImageJobCacheRunning = {
  status: 'running';
  updatedAt: string;
  runStatus?: string;
};

export type BrandImageJobCacheEntry =
  | BrandImageJobCacheRunning
  | BrandImageJobCacheDone
  | BrandImageJobCacheFailed;

export function brandImageJobCacheRoot(): string {
  const override = process.env.BRAND_IMAGE_JOB_CACHE_PATH?.trim();
  if (override) return override;
  return serverWritablePath('.data', 'brand-image-job-cache');
}

function cachePath(job: Pick<OnboardingBrandImageCursorJob, 'agentId' | 'runId'>): string {
  const id = brandImageJobLogId(job as OnboardingBrandImageCursorJob);
  return path.join(brandImageJobCacheRoot(), `${id}.json`);
}

export async function writeBrandImageJobCache(
  job: Pick<OnboardingBrandImageCursorJob, 'agentId' | 'runId'>,
  entry: BrandImageJobCacheEntry
): Promise<void> {
  const file = cachePath(job);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(entry) + '\n', 'utf8');
}

export async function readBrandImageJobCache(
  job: Pick<OnboardingBrandImageCursorJob, 'agentId' | 'runId'>
): Promise<BrandImageJobCacheEntry | null> {
  try {
    const raw = await readFile(cachePath(job), 'utf8');
    return JSON.parse(raw) as BrandImageJobCacheEntry;
  } catch {
    return null;
  }
}

export async function clearBrandImageJobCache(
  job: Pick<OnboardingBrandImageCursorJob, 'agentId' | 'runId'>
): Promise<void> {
  try {
    await rm(cachePath(job), { force: true });
  } catch {
    // ignore
  }
}

export const BRAND_IMAGE_CLIENT_WAIT_MS = 90_000;

export function brandImageJobPastClientWait(
  job: Pick<OnboardingBrandImageCursorJob, 'startedAt'>
): boolean {
  return Date.now() - job.startedAt > BRAND_IMAGE_CLIENT_WAIT_MS;
}