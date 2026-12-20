import { nonEmptyErrorMessage } from './ai-client';

/** Carries refund failure text for debugError alongside the primary AI error. */
export const AI_REFUND_FAILURE_APPEND = Symbol('aiRefundFailureAppend');

export function combineAiFailureWithRefund(aiErr: unknown, refundErr: unknown): Error {
  const aiMessage = nonEmptyErrorMessage(aiErr, 'AI request failed');
  const refundMessage = nonEmptyErrorMessage(refundErr, 'AI usage refund failed');
  const combined = new Error(aiMessage);
  combined.cause = aiErr;
  (combined as Error & { [AI_REFUND_FAILURE_APPEND]?: string })[AI_REFUND_FAILURE_APPEND] =
    refundMessage;
  return combined;
}

export function aiRefundFailureAppend(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const append = (err as { [AI_REFUND_FAILURE_APPEND]?: string })[AI_REFUND_FAILURE_APPEND];
  return append?.trim() || undefined;
}