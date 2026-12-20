import type { ChatMessage, OnboardingState } from './types';
import {
  prepareOnboardingStateForDraftPersistence,
  sanitizeOnboardingMessagesForServer,
} from './sanitize-draft';

export type OnboardingProgressScreen = 'chat' | 'answer_review' | 'review' | 'progress';

/** Server draft keeps owner password session-bound; never use client-only sanitize here. */
export async function putOnboardingProgressToServer(payload: {
  state: OnboardingState;
  messages: ChatMessage[];
  screen: OnboardingProgressScreen;
  accessToken?: string;
  companyId?: string;
}): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (payload.accessToken) headers.Authorization = `Bearer ${payload.accessToken}`;
  if (payload.companyId) headers['X-Company-Id'] = payload.companyId;

  return fetch('/api/onboarding/progress', {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      state: prepareOnboardingStateForDraftPersistence(payload.state),
      messages: sanitizeOnboardingMessagesForServer(payload.messages),
      screen: payload.screen,
      accessToken: payload.accessToken,
      companyId: payload.companyId,
    }),
  });
}