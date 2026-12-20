import { readFile, writeFile, unlink, mkdir } from 'fs/promises';
import path from 'path';
import { serverWritablePath } from './server-writable-path';

export type SiteResetProgressStep =
  | 'claiming'
  | 'removing_products'
  | 'clearing_setup'
  | 'publishing'
  | 'waiting_vercel'
  | 'complete'
  | 'failed';

export type SiteResetProgress = {
  taskId: string;
  step: SiteResetProgressStep;
  removeProducts: boolean;
  /** Steps that finished in this reset run (used by the UI — no fake checkmarks). */
  executedSteps?: SiteResetProgressStep[];
  error?: string;
  /** Set after GitHub publish succeeds — main-branch merge commit SHA. */
  publishCommitSha?: string;
  /** When we entered waiting_vercel (ms since epoch). */
  waitingVercelSince?: number;
  updatedAt: number;
};

function progressPath(companyId: string): string {
  return serverWritablePath('.data', 'site-reset-progress', `${companyId}.json`);
}

export async function readSiteResetProgress(
  companyId: string
): Promise<SiteResetProgress | null> {
  try {
    const raw = await readFile(progressPath(companyId), 'utf8');
    return JSON.parse(raw) as SiteResetProgress;
  } catch {
    return null;
  }
}

export async function writeSiteResetProgress(
  companyId: string,
  progress: SiteResetProgress
): Promise<void> {
  const file = progressPath(companyId);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify({ ...progress, updatedAt: Date.now() }, null, 2), 'utf8');
}

export async function clearSiteResetProgress(companyId: string): Promise<void> {
  await unlink(progressPath(companyId)).catch(() => undefined);
}

export async function setSiteResetProgressStep(
  companyId: string,
  patch: Pick<SiteResetProgress, 'taskId' | 'removeProducts'> & {
    step: SiteResetProgressStep;
    error?: string;
    publishCommitSha?: string;
    waitingVercelSince?: number;
    executedSteps?: SiteResetProgressStep[];
  }
): Promise<void> {
  const prev = await readSiteResetProgress(companyId);
  const sameTask = prev && prev.taskId === patch.taskId;
  const executedSteps =
    patch.executedSteps ??
    (sameTask && prev.executedSteps?.length ? prev.executedSteps : []);
  await writeSiteResetProgress(companyId, {
    taskId: patch.taskId,
    step: patch.step,
    removeProducts: patch.removeProducts,
    executedSteps,
    error: patch.error,
    publishCommitSha:
      patch.publishCommitSha ?? (sameTask ? prev.publishCommitSha : undefined),
    waitingVercelSince:
      patch.waitingVercelSince ??
      (patch.step === 'waiting_vercel' && sameTask && prev.waitingVercelSince
        ? prev.waitingVercelSince
        : patch.step === 'waiting_vercel'
          ? Date.now()
          : sameTask
            ? prev.waitingVercelSince
            : undefined),
    updatedAt: Date.now(),
  });
}