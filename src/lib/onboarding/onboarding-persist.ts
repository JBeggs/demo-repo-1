import type { ChatMessage, OnboardingState } from './types';
import { stripBrandCandidatesForLocalStorage } from './onboarding-brand-image-candidate-client';
import { stripBrandImageFlightForLocalStorage } from './brand-image-job-client';

const STORAGE_KEY = 'sitebuilder_onboarding_progress_v1';

export type OnboardingScreen = 'chat' | 'answer_review' | 'review' | 'progress';

export type OnboardingPersisted = {
  version: 1;
  /** Monotonic client save time (ms). */
  updatedAt: number;
  /** Increments on each successful local save. */
  revision: number;
  state: OnboardingState;
  messages: ChatMessage[];
  screen: OnboardingScreen;
  quickReplies?: string[];
};

let revisionCounter = 0;

function hydrateRevisionFromStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as OnboardingPersisted;
    if (typeof parsed.revision === 'number') {
      revisionCounter = Math.max(revisionCounter, parsed.revision);
    }
  } catch {
    // ignore
  }
}

function stripHeavyFieldsForQuota(state: OnboardingState): OnboardingState {
  const stripped = stripBrandImageFlightForLocalStorage(
    stripBrandCandidatesForLocalStorage(state)
  );
  return {
    ...stripped,
    logoDataUrl: undefined,
    bannerDataUrl: undefined,
    products: (stripped.products || []).map((p) => ({
      ...p,
      imageDataUrl: undefined,
    })),
  };
}

function slimMessagesForQuota(messages: ChatMessage[]): ChatMessage[] {
  return messages.slice(-48).map((m) => ({
    ...m,
    content: m.content.length > 4000 ? `${m.content.slice(0, 4000)}…` : m.content,
  }));
}

function isQuotaExceeded(err: unknown): boolean {
  if (!(err instanceof DOMException)) return false;
  return (
    err.name === 'QuotaExceededError' ||
    err.code === 22 ||
    err.code === 1014
  );
}

export type SaveOnboardingProgressResult = { ok: true } | { ok: false; reason: 'quota' | 'error' };

export function saveOnboardingProgress(payload: {
  state: OnboardingState;
  messages: ChatMessage[];
  screen: OnboardingScreen;
  quickReplies?: string[];
}): SaveOnboardingProgressResult {
  if (typeof window === 'undefined') return { ok: false, reason: 'error' };
  hydrateRevisionFromStorage();
  revisionCounter += 1;
  const build = (state: OnboardingState, messages: ChatMessage[]): OnboardingPersisted => ({
    version: 1,
    updatedAt: Date.now(),
    revision: revisionCounter,
    state: stripBrandImageFlightForLocalStorage(
      stripBrandCandidatesForLocalStorage({
        ...state,
        password: undefined,
        accessToken: undefined,
        refreshToken: undefined,
      })
    ),
    messages,
    screen: payload.screen,
    quickReplies: payload.quickReplies,
  });

  const attempt = (data: OnboardingPersisted): SaveOnboardingProgressResult => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return { ok: true };
    } catch (err) {
      if (isQuotaExceeded(err)) return { ok: false, reason: 'quota' };
      return { ok: false, reason: 'error' };
    }
  };

  let data = build(payload.state, payload.messages);
  let res = attempt(data);
  if (res.ok) return res;

  if (res.reason === 'quota') {
    data = build(stripHeavyFieldsForQuota(payload.state), slimMessagesForQuota(payload.messages));
    res = attempt(data);
    if (res.ok) return res;
  }

  return res;
}

export function loadOnboardingProgress(): OnboardingPersisted | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OnboardingPersisted & { updatedAt?: number };
    if (parsed.version !== 1) return null;
    if (typeof parsed.updatedAt !== 'number') {
      parsed.updatedAt = 0;
    }
    if (typeof parsed.revision !== 'number') {
      parsed.revision = 0;
    }
    revisionCounter = Math.max(revisionCounter, parsed.revision);
    return parsed;
  } catch {
    return null;
  }
}

export function clearOnboardingProgress(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
  revisionCounter = 0;
}

export { STORAGE_KEY as ONBOARDING_PROGRESS_STORAGE_KEY };

/** @deprecated use saveOnboardingProgress */
export function saveLaunchState(state: OnboardingState): void {
  const existing = loadOnboardingProgress();
  saveOnboardingProgress({
    state,
    messages: existing?.messages || [],
    screen: existing?.screen || 'review',
    quickReplies: existing?.quickReplies,
  });
}