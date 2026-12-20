export const AI_USAGE_REFRESH_EVENT = 'sb-ai-usage-refresh';

export function dispatchAiUsageRefresh(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(AI_USAGE_REFRESH_EVENT));
}