/** Returns text to send, or null when the message is empty/whitespace-only. */
export function messageForSend(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return trimmed;
}

export function shouldSubmitChatOnEnter(
  key: string,
  shiftKey: boolean,
  isComposing: boolean
): boolean {
  return key === 'Enter' && !shiftKey && !isComposing;
}

/** Max visible rows before the composer scrolls. */
export const CHAT_COMPOSER_MAX_ROWS = 6;