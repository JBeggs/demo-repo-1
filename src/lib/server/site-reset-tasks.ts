import { randomUUID } from 'crypto';
import { mockApiEnabled } from './mock-backend';
import { SITE_RESET_FEE_ZAR } from '@/config/site-reset';
import { requestOwnerAdminTask } from './admin-task-request';
import { readBackendErrorMessage } from './backend-http';
import { fetchFailureMessage } from './fetch-error-message';

const OWNER_SITE_RESET_TASKS_PATH = '/v1/admin/tasks/owner/?kind=site_reset';
export const OWNER_SITE_RESET_APPLIED_PATH = '/v1/admin/tasks/owner/site-reset/applied/';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

export type SiteResetTaskStatus = 'open' | 'in_progress' | 'done';

export type SiteResetTask = {
  id: string;
  kind: 'site_reset';
  status: SiteResetTaskStatus;
  metadata: {
    fee_zar: number;
    remove_products?: boolean;
    company_slug?: string;
    github_repo?: string;
    approved?: boolean;
    reset_applied?: boolean;
  };
  created_at?: string;
};

type MockRow = SiteResetTask & { companyId: string };

const mockSiteResetTasks: MockRow[] = [];

export function mockSiteResetTasksForTests() {
  return mockSiteResetTasks;
}

export function mockApproveSiteReset(companyId: string) {
  const row = [...mockSiteResetTasks]
    .reverse()
    .find((t) => t.companyId === companyId && t.kind === 'site_reset');
  if (row) {
    row.status = 'done';
    row.metadata.approved = true;
  }
  return row;
}

export function mockMarkSiteResetApplied(taskId: string) {
  const row = mockSiteResetTasks.find((t) => t.id === taskId);
  if (row) row.metadata.reset_applied = true;
}

/** E2E: task marked applied on server while site-config on disk stays published (stuck reset). */
export function mockStuckSiteResetPublished(companyId: string): SiteResetTask | null {
  const row = [...mockSiteResetTasks]
    .reverse()
    .find((t) => t.companyId === companyId && t.kind === 'site_reset');
  if (!row) return null;
  row.status = 'done';
  row.metadata.approved = true;
  row.metadata.reset_applied = true;
  return { ...row };
}

export type SiteResetTaskLookup =
  | { ok: true; task: SiteResetTask | null }
  | { ok: false; status: number; error: string; cause?: unknown };

async function fetchOwnerSiteResetTask(
  accessToken: string,
  companyId: string
): Promise<SiteResetTaskLookup> {
  if (mockApiEnabled()) {
    const row = [...mockSiteResetTasks]
      .reverse()
      .find((t) => t.companyId === companyId && t.kind === 'site_reset');
    return { ok: true, task: row ? { ...row } : null };
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${OWNER_SITE_RESET_TASKS_PATH}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'X-Company-Id': companyId,
      },
      cache: 'no-store',
    });
  } catch (err) {
    return {
      ok: false,
      status: 502,
      error: fetchFailureMessage(err, `Backend request failed for ${OWNER_SITE_RESET_TASKS_PATH}`),
      cause: err,
    };
  }

  if (res.status === 404) {
    return { ok: true, task: null };
  }

  if (!res.ok) {
    const error = await readBackendErrorMessage(res, OWNER_SITE_RESET_TASKS_PATH);
    return { ok: false, status: res.status, error };
  }

  const data = (await res.json().catch(() => null)) as
    | { task?: SiteResetTask }
    | SiteResetTask
    | null;
  if (data && typeof data === 'object' && 'task' in data && data.task) {
    return { ok: true, task: data.task };
  }
  if (data && typeof data === 'object' && 'id' in data) {
    return { ok: true, task: data as SiteResetTask };
  }
  return { ok: true, task: null };
}

export async function getSiteResetTask(
  accessToken: string,
  companyId: string
): Promise<SiteResetTaskLookup> {
  return fetchOwnerSiteResetTask(accessToken, companyId);
}

export type RequestSiteResetTaskResult =
  | { ok: true; created: boolean; task?: SiteResetTask }
  | { ok: false; status: number; error: string; cause?: unknown };

export async function requestSiteResetTask(params: {
  accessToken: string;
  companyId: string;
  removeProducts: boolean;
  companySlug?: string;
  githubRepo?: string;
}): Promise<RequestSiteResetTaskResult> {
  const metadata = {
    fee_zar: SITE_RESET_FEE_ZAR,
    remove_products: params.removeProducts,
    company_slug: params.companySlug,
    github_repo: params.githubRepo,
  };

  if (mockApiEnabled()) {
    const existing = [...mockSiteResetTasks]
      .reverse()
      .find(
        (t) =>
          t.companyId === params.companyId &&
          t.kind === 'site_reset' &&
          t.status !== 'done'
      );
    if (existing) {
      return { ok: true, created: false, task: { ...existing } };
    }
    const task: MockRow = {
      id: randomUUID(),
      companyId: params.companyId,
      kind: 'site_reset',
      status: 'open',
      metadata,
    };
    mockSiteResetTasks.push(task);
    return { ok: true, created: true, task: { ...task } };
  }

  const result = await requestOwnerAdminTask({
    accessToken: params.accessToken,
    companyId: params.companyId,
    kind: 'site_reset',
    title: `Paid site reset — R${SITE_RESET_FEE_ZAR}`,
    description: 'Owner requested a once-off site design/setup reset after launch.',
    metadata,
  });
  if (!result.ok) {
    return { ok: false, status: result.status, error: result.error, cause: result.cause };
  }

  const lookup = await fetchOwnerSiteResetTask(params.accessToken, params.companyId);
  if (!lookup.ok) {
    return {
      ok: false,
      status: lookup.status,
      error: lookup.error,
      cause: lookup.cause,
    };
  }

  return { ok: true, created: result.created, task: lookup.task ?? undefined };
}

export function isSiteResetApproved(task: SiteResetTask | null): boolean {
  if (!task) return false;
  if (task.metadata.reset_applied) return false;
  return task.status === 'done' && task.metadata.approved === true;
}

export function isSiteResetPending(task: SiteResetTask | null): boolean {
  if (!task) return false;
  if (task.metadata.reset_applied) return false;
  return task.status === 'open' || task.status === 'in_progress';
}

export type MarkSiteResetAppliedResult =
  | { ok: true; task: SiteResetTask; alreadyApplied: boolean }
  | { ok: false; status: number; error: string; cause?: unknown };

/** Persist reset_applied on the backend (claim) for one approved task id — idempotent when already applied on that task. */
export async function markSiteResetApplied(
  accessToken: string,
  companyId: string,
  taskId: string
): Promise<MarkSiteResetAppliedResult> {
  if (mockApiEnabled()) {
    const row = mockSiteResetTasks.find(
      (t) =>
        t.id === taskId &&
        t.companyId === companyId &&
        t.kind === 'site_reset' &&
        t.status === 'done' &&
        t.metadata.approved === true
    );
    if (!row) {
      return {
        ok: false,
        status: 409,
        error:
          'Backend returned 409 for /v1/admin/tasks/owner/site-reset/applied/: Site reset is not approved for this task yet.',
      };
    }
    const alreadyApplied = Boolean(row.metadata.reset_applied);
    if (!alreadyApplied) {
      row.metadata.reset_applied = true;
    }
    return { ok: true, task: { ...row }, alreadyApplied };
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${OWNER_SITE_RESET_APPLIED_PATH}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'X-Company-Id': companyId,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ task_id: taskId }),
      cache: 'no-store',
    });
  } catch (err) {
    return {
      ok: false,
      status: 502,
      error: fetchFailureMessage(err, `Backend request failed for ${OWNER_SITE_RESET_APPLIED_PATH}`),
      cause: err,
    };
  }

  if (res.status === 409) {
    const error = await readBackendErrorMessage(res, OWNER_SITE_RESET_APPLIED_PATH);
    return { ok: false, status: 409, error };
  }

  if (!res.ok) {
    const error = await readBackendErrorMessage(res, OWNER_SITE_RESET_APPLIED_PATH);
    return { ok: false, status: res.status, error };
  }

  const data = (await res.json().catch(() => null)) as
    | { task?: SiteResetTask }
    | SiteResetTask
    | null;
  const task =
    data && typeof data === 'object' && 'task' in data && data.task
      ? data.task
      : data && typeof data === 'object' && 'id' in data
        ? (data as SiteResetTask)
        : null;
  if (!task) {
    const lookup = await fetchOwnerSiteResetTask(accessToken, companyId);
    if (!lookup.ok || !lookup.task || lookup.task.id !== taskId) {
      return {
        ok: false,
        status: 502,
        error: `Backend returned invalid response for ${OWNER_SITE_RESET_APPLIED_PATH}.`,
      };
    }
    return {
      ok: true,
      task: lookup.task,
      alreadyApplied: Boolean(lookup.task.metadata.reset_applied),
    };
  }
  if (task.id !== taskId) {
    return {
      ok: false,
      status: 409,
      error: `Backend returned 409 for ${OWNER_SITE_RESET_APPLIED_PATH}: Site reset task id does not match.`,
    };
  }
  return {
    ok: true,
    task,
    alreadyApplied: Boolean(task.metadata.reset_applied),
  };
}