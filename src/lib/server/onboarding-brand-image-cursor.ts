import { BANNER_TARGET_HEIGHT, BANNER_TARGET_WIDTH } from '@/lib/brand-image-spec';
import { createHash, randomBytes } from 'crypto';
import type { OnboardingState } from '@/lib/onboarding/types';
import { markBrandImageGenerationCompleted } from '@/lib/onboarding/brand-image-generation-billing';
import {
  createCursorCloudAgent,
  cursorApiConfigured,
  cursorRunFinishedOk,
  cursorRunStillRunning,
  cursorRunFinishedFailed,
  cursorRunStatusNormalized,
  downloadCursorArtifactBytes,
  fetchCursorRun,
  listCursorArtifacts,
  resolveCursorAgentRunId,
} from './cursor-cloud-agents';
import { brandRepoUrl } from './onboarding-brand-repo';
import {
  AiImageGenerationError,
  classifyCursorAgentCreateFailure,
  classifyImageThrownError,
} from './ai-image-errors';
import {
  formatOwnerBannerNotesForPrompt,
  formatOwnerLogoNotesForPrompt,
} from '@/lib/onboarding/logo-generation-notes';
import { logBrandImageFailure, type BrandImageFailureStep } from './brand-image-debug';

/** Repo folder name; Cursor artifact API also expects an `artifacts/` prefix for indexing. */
export const BRAND_IMAGE_ARTIFACT_DIR = 'onboarding-brand';
export const BRAND_IMAGE_ARTIFACT_STORAGE_PREFIX = `artifacts/${BRAND_IMAGE_ARTIFACT_DIR}`;
export const BRAND_IMAGE_JOB_TIMEOUT_MS = 15 * 60 * 1000;

export const BRAND_IMAGE_AGENT_NO_GIT_LINE =
  'Do NOT commit, push, or create branches or PRs; only save the listed run artifacts.';

export type OnboardingBrandImageCursorJob = {
  kind: 'logo' | 'banner';
  agentId: string;
  runId: string;
  fileStem: string;
  modelUsed: string;
  startedAt: number;
  usageKey: string;
  /** When false, the job is the complimentary first logo or banner generation. */
  chargesUsage?: boolean;
  /** Idempotency key when usage was committed via backend consume. */
  requestId?: string;
  /** Legacy reserve-on-start; refunded on failure when present. */
  consumptionId?: string;
  backendCommitted?: boolean;
  backendRefundAmounts?: import('./ai-usage-types').BackendAiRefundAmounts;
  onboardingSessionToken?: string;
  /** Set after a successful generation consumes one edit (prevents double charge). */
  usageCommitted?: boolean;
};

function slugStem(name: string): string {
  const base =
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'shop';
  return `${base}-${randomBytes(4).toString('hex')}`;
}

function branchRef(): string {
  return (process.env.CURSOR_BRAND_REPO_BRANCH || process.env.CURSOR_RESEARCH_BRANCH || 'main').trim();
}

export function buildLogoPrompt(params: {
  businessName: string;
  whatYouSell: string;
  brandColor: string;
  fileStem: string;
  branch: string;
  ownerLogoNotes?: string;
}): string {
  const notesLine = formatOwnerLogoNotesForPrompt(params.ownerLogoNotes);
  return `You are a brand designer helping a small business onboarding flow.

Business name: ${params.businessName}
What they sell: ${params.whatYouSell}
Brand colour (use as accent): ${params.brandColor}
${notesLine ? `${notesLine}\n` : ''}
Create **three distinct** simple flat logo options (square ~512×512, PNG). Each must include or clearly show the business name "${params.businessName}" (readable lettering is required for logos). Each should work on light backgrounds with no unrelated watermarks.

Save exactly three PNG files so they are registered as **Cursor run artifacts** (required path prefix):
  ${BRAND_IMAGE_ARTIFACT_STORAGE_PREFIX}/${params.fileStem}-logo-1.png
  ${BRAND_IMAGE_ARTIFACT_STORAGE_PREFIX}/${params.fileStem}-logo-2.png
  ${BRAND_IMAGE_ARTIFACT_STORAGE_PREFIX}/${params.fileStem}-logo-3.png

Do not add other files.
${BRAND_IMAGE_AGENT_NO_GIT_LINE}
The onboarding app downloads images from the Cursor artifact API when the run finishes.`;
}

export function buildBannerPrompt(params: {
  businessName: string;
  whatYouSell: string;
  brandColor: string;
  fileStem: string;
  branch: string;
  ownerBannerNotes?: string;
}): string {
  const notesLine = formatOwnerBannerNotesForPrompt(params.ownerBannerNotes);
  return `You are a brand designer helping a small business website onboarding.

Business name: ${params.businessName}
What they sell: ${params.whatYouSell}
Brand colour: ${params.brandColor}
${notesLine ? `${notesLine}\n` : ''}
Create **three distinct** wide hero banners for a storefront homepage. Each PNG must be exactly ${BANNER_TARGET_WIDTH}×${BANNER_TARGET_HEIGHT} pixels (5:2 landscape), generated natively at that size: do not generate a smaller image and resize or upscale it, and do not downscale it. The site shows the banner full-width and crops it to a wide strip on large screens and to a squarer crop on phones, so keep the main subject in the centre and let the edges be plain background. No words, letters, brand name text, or lettering in the image — photography or illustration only. No stock watermarks.

Save exactly three PNG files as Cursor run artifacts:
  ${BRAND_IMAGE_ARTIFACT_STORAGE_PREFIX}/${params.fileStem}-banner-1.png
  ${BRAND_IMAGE_ARTIFACT_STORAGE_PREFIX}/${params.fileStem}-banner-2.png
  ${BRAND_IMAGE_ARTIFACT_STORAGE_PREFIX}/${params.fileStem}-banner-3.png

${BRAND_IMAGE_AGENT_NO_GIT_LINE}`;
}

function brandImageArtifactPathMatches(
  normalizedPath: string,
  fileStem: string,
  kind: 'logo' | 'banner'
): boolean {
  const base = normalizedPath.split('/').pop() || '';
  const prefix = `${fileStem}-${kind}-`;
  if (!base.toLowerCase().startsWith(prefix)) return false;
  if (!/\.(png|jpg|jpeg|webp)$/i.test(base)) return false;
  return (
    normalizedPath.startsWith(`${BRAND_IMAGE_ARTIFACT_STORAGE_PREFIX}/`) ||
    normalizedPath.startsWith(`${BRAND_IMAGE_ARTIFACT_DIR}/`) ||
    normalizedPath.includes(`/${BRAND_IMAGE_ARTIFACT_DIR}/`)
  );
}

export function pickBrandImageArtifactPaths(
  items: { path?: string }[],
  fileStem: string,
  kind: 'logo' | 'banner'
): string[] {
  const found = new Set<string>();
  for (const item of items) {
    const p = (item.path || '').replace(/\\/g, '/');
    if (!p) continue;
    if (!brandImageArtifactPathMatches(p, fileStem, kind)) continue;
    found.add(p);
  }
  return [...found].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export function brandRepoCreateLogFields(): { repoHost: string; repoPath: string; branch: string } {
  const branch = branchRef();
  try {
    const url = new URL(brandRepoUrl());
    return { repoHost: url.hostname, repoPath: url.pathname, branch };
  } catch {
    return { repoHost: 'unknown', repoPath: '', branch };
  }
}

function mimeForPath(path: string): string {
  const low = path.toLowerCase();
  if (low.endsWith('.png')) return 'image/png';
  if (low.endsWith('.jpg') || low.endsWith('.jpeg')) return 'image/jpeg';
  if (low.endsWith('.webp')) return 'image/webp';
  return 'image/png';
}

export function bytesToDataUrl(buf: Buffer, mime: string): string {
  return `data:${mime};base64,${buf.toString('base64')}`;
}

export function cursorBrandImageAvailable(): boolean {
  return cursorApiConfigured();
}

export async function startOnboardingBrandImageCursorJob(params: {
  kind: 'logo' | 'banner';
  businessName: string;
  whatYouSell: string;
  brandColor?: string;
  ownerLogoNotes?: string;
  ownerBannerNotes?: string;
  usageKey: string;
  chargesUsage?: boolean;
}): Promise<OnboardingBrandImageCursorJob> {
  const fileStem = slugStem(params.businessName);
  const brandColor = params.brandColor || '#4F46E5';
  const branch = branchRef();
  const repoUrl = brandRepoUrl();
  const promptParams = {
    businessName: params.businessName,
    whatYouSell: params.whatYouSell,
    brandColor,
    fileStem,
    branch,
  };
  const prompt =
    params.kind === 'logo'
      ? buildLogoPrompt({ ...promptParams, ownerLogoNotes: params.ownerLogoNotes })
      : buildBannerPrompt({ ...promptParams, ownerBannerNotes: params.ownerBannerNotes });

  const repoMeta = brandRepoCreateLogFields();
  try {
    const launched = await createCursorCloudAgent({
      prompt,
      repoUrl,
      startingRef: branch,
      autoCreatePR: false,
    });
    console.info('[onboarding/brand-image-cursor] agent_created', {
      kind: params.kind,
      jobId: launched.agentId
        ? createHash('sha256').update(`${launched.agentId}:${launched.runId || ''}`).digest('hex').slice(0, 12)
        : 'unknown',
      runId: launched.runId,
      modelUsed: launched.modelUsed,
      ...repoMeta,
    });
    const runId = await resolveCursorAgentRunId(launched.agentId, launched.runId);
    if (!launched.agentId || !runId) {
      throw new AiImageGenerationError(
        'image_run_failed',
        'Cursor agent started without run id'
      );
    }
    return {
      kind: params.kind,
      agentId: launched.agentId,
      runId,
      fileStem,
      modelUsed: launched.modelUsed,
      startedAt: Date.now(),
      usageKey: params.usageKey,
      chargesUsage: params.chargesUsage !== false,
    };
  } catch (err) {
    throw classifyCursorAgentCreateFailure(err);
  }
}

export type BrandImageCursorPollResult =
  | { status: 'running'; runStatus?: string }
  | {
      status: 'failed';
      error: AiImageGenerationError;
      failureStep?: BrandImageFailureStep;
    }
  | { status: 'done'; images: string[] };

export async function pollOnboardingBrandImageCursorJob(
  job: OnboardingBrandImageCursorJob
): Promise<BrandImageCursorPollResult> {
  if (Date.now() - job.startedAt > BRAND_IMAGE_JOB_TIMEOUT_MS) {
    logBrandImageFailure('cursor_poll', {
      kind: job.kind,
      jobId: brandImageJobLogId(job),
      runId: job.runId,
      code: 'image_timeout',
      message: 'Cursor run timed out',
    });
    return {
      status: 'failed',
      failureStep: 'cursor_poll',
      error: new AiImageGenerationError('image_timeout', 'Cursor run timed out'),
    };
  }

  try {
    const run = await fetchCursorRun(job.agentId, job.runId);
    const runStatus = cursorRunStatusNormalized(run.status);
    if (cursorRunStillRunning(run.status)) {
      return { status: 'running', runStatus };
    }
    if (cursorRunFinishedFailed(run.status)) {
      const detail =
        run.error?.trim() ||
        run.result?.trim() ||
        `status ${runStatus || 'unknown'}`;
      const message = `Cursor run failed (${detail})`;
      logBrandImageFailure('cursor_poll', {
        kind: job.kind,
        jobId: brandImageJobLogId(job),
        runId: job.runId,
        code: 'image_run_failed',
        message: message.slice(0, 300),
      });
      return {
        status: 'failed',
        failureStep: 'cursor_poll',
        error: new AiImageGenerationError('image_run_failed', message),
      };
    }
    if (!cursorRunFinishedOk(run.status)) {
      return { status: 'running', runStatus: runStatus || 'PENDING' };
    }

    let items: Awaited<ReturnType<typeof listCursorArtifacts>>;
    try {
      items = await listCursorArtifacts(job.agentId);
    } catch (err) {
      const error = classifyImageThrownError(err);
      logBrandImageFailure('cursor_artifact_list', {
        kind: job.kind,
        jobId: brandImageJobLogId(job),
        runId: job.runId,
        code: error.code,
        httpStatus: error.providerStatus,
        message: error.message.slice(0, 300),
      });
      return { status: 'failed', failureStep: 'cursor_artifact_list', error };
    }
    const paths = pickBrandImageArtifactPaths(items, job.fileStem, job.kind);
    const artifactPathsListed = items
      .map((i) => i.path)
      .filter((p): p is string => Boolean(p))
      .slice(0, 12);
    if (!paths.length) {
      const sample = artifactPathsListed.join(', ') || '(artifact API returned no paths)';
      const message = `No brand image files found in Cursor artifacts (expected ${BRAND_IMAGE_ARTIFACT_STORAGE_PREFIX}/${job.fileStem}-${job.kind}-N.png; listed: ${sample})`;
      logBrandImageFailure('cursor_artifact_list', {
        kind: job.kind,
        jobId: brandImageJobLogId(job),
        runId: job.runId,
        runStatus,
        artifactCount: items.length,
        message: message.slice(0, 400),
      });
      return {
        status: 'failed',
        failureStep: 'cursor_artifact_list',
        error: new AiImageGenerationError('image_run_failed', message),
      };
    }

    console.info('[onboarding/brand-image-cursor] run_succeeded', {
      jobId: brandImageJobLogId(job),
      runId: job.runId,
      runStatus,
      imageCount: paths.length,
      fileStem: job.fileStem,
    });

    const images: string[] = [];
    for (const path of paths.slice(0, 3)) {
      try {
        const bytes = await downloadCursorArtifactBytes(job.agentId, path);
        images.push(bytesToDataUrl(bytes, mimeForPath(path)));
      } catch (err) {
        const error = classifyImageThrownError(err);
        logBrandImageFailure('cursor_artifact_download', {
          kind: job.kind,
          jobId: brandImageJobLogId(job),
          runId: job.runId,
          path,
          code: error.code,
          httpStatus: error.providerStatus,
          message: error.message.slice(0, 300),
        });
        return { status: 'failed', failureStep: 'cursor_artifact_download', error };
      }
    }
    return { status: 'done', images };
  } catch (err) {
    const error = classifyImageThrownError(err);
    logBrandImageFailure('cursor_poll', {
      kind: job.kind,
      jobId: brandImageJobLogId(job),
      runId: job.runId,
      code: error.code,
      httpStatus: error.providerStatus,
      message: error.message.slice(0, 300),
    });
    return {
      status: 'failed',
      failureStep: 'cursor_poll',
      error,
    };
  }
}

export function mergeJobIntoState(
  state: OnboardingState,
  job: OnboardingBrandImageCursorJob
): OnboardingState {
  return {
    ...state,
    brandImageCursorJob: job,
    pendingImageGeneration: undefined,
    brandImageGenerationStartedAt: job.startedAt,
    imageGenerationError: undefined,
  };
}

export function stateAfterBrandImages(
  state: OnboardingState,
  kind: 'logo' | 'banner',
  previewUrls: string[],
  candidateSetId?: string
): OnboardingState {
  const base = {
    ...state,
    brandImageCursorJob: undefined,
    pendingImageGeneration: undefined,
    brandImageGenerationStartedAt: undefined,
    imageGenerationError: undefined,
    brandImageCandidateSetId: candidateSetId,
  };
  const completed = markBrandImageGenerationCompleted(base, kind);
  if (kind === 'logo') {
    return {
      ...completed,
      generatedLogoCandidates: previewUrls,
      brandingStep: 'logo_pick',
    };
  }
  return {
    ...completed,
    generatedBannerCandidates: previewUrls,
    brandingStep: 'banner_pick',
  };
}

/** Stable id for logging without secrets. */
export function brandImageJobLogId(job: OnboardingBrandImageCursorJob): string {
  return createHash('sha256')
    .update(`${job.agentId}:${job.runId}`)
    .digest('hex')
    .slice(0, 12);
}