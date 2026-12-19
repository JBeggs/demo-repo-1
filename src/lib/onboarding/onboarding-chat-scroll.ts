/** Pixels from the bottom of the chat scroll container treated as "at bottom". */
export const CHAT_SCROLL_NEAR_BOTTOM_PX = 120;

export function isChatNearBottom(
  el: Pick<HTMLElement, 'scrollHeight' | 'scrollTop' | 'clientHeight'>,
  thresholdPx = CHAT_SCROLL_NEAR_BOTTOM_PX
): boolean {
  const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
  return distanceFromBottom <= thresholdPx;
}

export function shouldAutoScrollChatOnMessages(
  previousCount: number,
  nextCount: number,
  nearBottom: boolean
): boolean {
  return nextCount > previousCount && nearBottom;
}

export function scrollChatContainerToBottom(
  el: HTMLElement,
  behavior: ScrollBehavior = 'smooth'
): void {
  const top = Math.max(0, el.scrollHeight - el.clientHeight);
  el.scrollTo({ top, behavior });
}