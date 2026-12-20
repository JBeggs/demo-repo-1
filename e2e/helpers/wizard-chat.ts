import type { Page } from '@playwright/test';
import { gotoOnboardingHome } from './onboarding-progress';

const STORAGE_KEY = 'sitebuilder_onboarding_progress_v1';

type StoredProgress = {
  state: Record<string, unknown>;
  messages: { id: string; role: string; content: string; createdAt: number }[];
  screen?: string;
  quickReplies?: string[];
};

/** Append one scripted user turn via /api/onboarding/chat and persist to localStorage (then reload). */
export async function wizardChatTurn(page: Page, userText: string) {
  await page.evaluate(
    async ({ key, text }) => {
      const raw = localStorage.getItem(key);
      const prog = raw
        ? (JSON.parse(raw) as StoredProgress)
        : { state: { phase: 'language' }, messages: [] };
      const userMsg = {
        id: `e2e-u-${Date.now()}`,
        role: 'user',
        content: text,
        createdAt: Date.now(),
      };
      const messages = [...(prog.messages || []), userMsg];
      const res = await fetch('/api/onboarding/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages, state: prog.state }),
      });
      const data = (await res.json()) as {
        state?: Record<string, unknown>;
        assistantMessage?: string;
        quickReplies?: string[];
        error?: string;
      };
      if (!res.ok || !data.state) {
        throw new Error(data.error || `chat failed ${res.status}`);
      }
      const assistantMsg = {
        id: `e2e-a-${Date.now()}`,
        role: 'assistant',
        content: data.assistantMessage || '',
        createdAt: Date.now(),
      };
      const next: StoredProgress = {
        state: data.state,
        messages: [...messages, assistantMsg],
        screen: 'chat',
        quickReplies: data.quickReplies,
      };
      localStorage.setItem(key, JSON.stringify(next));
    },
    { key: STORAGE_KEY, text: userText }
  );
  await page.reload();
  await gotoOnboardingHome(page);
}

export async function readWizardPhase(page: Page): Promise<string> {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    if (!raw) return 'language';
    const prog = JSON.parse(raw) as StoredProgress;
    return prog.state?.phase || 'language';
  }, STORAGE_KEY);
}

/**
 * Seed wizard progress (server draft + localStorage) and load the wizard from it.
 *
 * The seed is written from a page that is NOT running the wizard (the JSON progress endpoint).
 * A running wizard saves its own state to both stores whenever it changes (for example the
 * fresh language-step state right after localStorage.clear()), and that save can land after the
 * seed and be picked as the newest snapshot on reload, leaving the wizard on the language step.
 */
export async function putWizardProgress(page: Page, progress: StoredProgress) {
  await page.goto('/api/onboarding/progress');
  const put = await page.request.put('/api/onboarding/progress', { data: progress });
  if (!put.ok()) throw new Error('seed progress PUT failed ' + put.status());
  await page.evaluate(
    ({ key, payload }) => {
      localStorage.setItem(key, JSON.stringify(payload));
    },
    { key: STORAGE_KEY, payload: progress }
  );
  await gotoOnboardingHome(page);
}

/** Minimum box for WCAG 2.5.8 (24×24 CSS px). */
export async function expectMinTapBox(
  page: Page,
  locator: ReturnType<Page['locator']>,
  label: string
) {
  const box = await locator.boundingBox();
  if (!box) throw new Error(`No box for ${label}`);
  if (box.width < 24 || box.height < 24) {
    throw new Error(`${label} tap box ${box.width}×${box.height} < 24×24`);
  }
}

const ZU_ENGLISH_LEAKS = [
  /^Monthly$/i,
  /^Annual \(2 months free\)/i,
  /Billing interval/i,
  /^Send message$/i,
  /^Read replies aloud$/i,
  /Switch to dark mode/i,
  /header & footer applied/i,
  /FREE · R0/i,
  /R0\/month/i,
];

export async function assertNoZuEnglishLeaks(page: Page) {
  const scope = page.getByTestId('onboarding-review-panel');
  await scope.waitFor({ state: 'visible', timeout: 15_000 });
  const body = await scope.innerText();
  for (const re of ZU_ENGLISH_LEAKS) {
    if (re.test(body)) {
      throw new Error(`isiZulu flow English leak matched ${re}: ${body.slice(0, 200)}`);
    }
  }
  const toggle = page.getByTestId('plan-billing-interval-toggle');
  if (await toggle.isVisible().catch(() => false)) {
    const t = await toggle.innerText();
    for (const re of ZU_ENGLISH_LEAKS) {
      if (re.test(t)) throw new Error(`Billing toggle leak ${re}`);
    }
  }
}