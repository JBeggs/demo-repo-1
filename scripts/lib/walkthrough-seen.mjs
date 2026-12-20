/** Same key as src/lib/onboarding/walkthrough-flag.ts */
export const WALKTHROUGH_STORAGE_KEY = 'sb_walkthrough_v1';

/**
 * Wizard-focused checks run as a returning visitor: the first-visit walkthrough
 * (shown before the chat wizard) is already dismissed. Works on a BrowserContext or a Page.
 */
export async function skipFirstVisitWalkthrough(target) {
  await target.addInitScript((key) => {
    if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') return;
    window.localStorage.setItem(key, JSON.stringify({ exit: 'skipped', at: 'check-script' }));
  }, WALKTHROUGH_STORAGE_KEY);
}
