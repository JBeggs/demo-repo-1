import { isScriptedChatLang, type ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

/**
 * Show-once rule for the first-visit walkthrough: shown on the unlaunched builder at "/"
 * while localStorage `sb_walkthrough_v1` has no exit. Skip and finish both set `exit`.
 * The language picked in the walkthrough is stored in the same record (`lang`) and is the
 * language for "How it works", the reopened walkthrough, the wizard chrome before the
 * wizard's own language question is answered, and /how-pricing-works.
 * Bump the key (v2) on purpose when the pricing story changes a lot.
 */
export const WALKTHROUGH_STORAGE_KEY = 'sb_walkthrough_v1';

export type WalkthroughExit = 'skipped' | 'completed';

type WalkthroughRecord = { exit?: WalkthroughExit; at?: string; lang?: ScriptedChatLang };

function readRecord(storage: Pick<Storage, 'getItem'>): WalkthroughRecord | null {
  const raw = storage.getItem(WALKTHROUGH_STORAGE_KEY);
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object') return parsed as WalkthroughRecord;
  } catch {
    // Unreadable value: treat as seen, like any stored value before.
  }
  return {};
}

/** True when this browser has already skipped or finished the walkthrough. */
export function walkthroughSeen(storage: Pick<Storage, 'getItem'>): boolean {
  const record = readRecord(storage);
  if (record === null) return false;
  // A record holding only a language (picked before skipping or finishing) is not an exit.
  return !(record.lang !== undefined && record.exit === undefined && record.at === undefined);
}

/** Language picked in the walkthrough, or null when none was picked. */
export function walkthroughLanguage(storage: Pick<Storage, 'getItem'>): ScriptedChatLang | null {
  const record = readRecord(storage);
  return record && isScriptedChatLang(record.lang) ? (record.lang as ScriptedChatLang) : null;
}

/** Remember the language picked in the walkthrough, keeping any recorded exit. */
export function saveWalkthroughLanguage(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  lang: ScriptedChatLang
): void {
  const record = readRecord(storage) ?? {};
  storage.setItem(WALKTHROUGH_STORAGE_KEY, JSON.stringify({ ...record, lang }));
}

export function markWalkthroughSeen(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  exit: WalkthroughExit,
  lang: ScriptedChatLang
): void {
  storage.setItem(WALKTHROUGH_STORAGE_KEY, JSON.stringify({ exit, at: new Date().toISOString(), lang }));
}
