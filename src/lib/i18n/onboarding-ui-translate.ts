import type { UiKey } from './onboarding-ui';
import { ONBOARDING_UI_EN } from './onboarding-ui';
import { isScriptedChatLang } from './scripted-chat-lang';
import { aiConfigured, chatCompletion } from '@/lib/server/ai-client';
import { OnboardingGenerationError } from '@/lib/server/onboarding-generation-error';
import { languageLabel } from './onboarding-languages';

const cache = new Map<string, string>();

function cacheKey(lang: string, key: string) {
  return `${lang}:${key}`;
}

function targetLanguageName(lang: string, custom?: string): string {
  if (lang === 'other' && custom?.trim()) return custom.trim();
  return languageLabel(lang);
}

/** AI translation for picker languages without static tables (e.g. other). Logs missing keys. */
export async function translateUiStringAsync(
  lang: string,
  key: UiKey,
  customLocale?: string
): Promise<string> {
  if (lang === 'en') return ONBOARDING_UI_EN[key];
  if (isScriptedChatLang(lang)) {
    throw new Error(`translateUiStringAsync called for scripted lang ${lang}.${key}`);
  }
  const ck = cacheKey(lang, key);
  const hit = cache.get(ck);
  if (hit) return hit;

  const english = ONBOARDING_UI_EN[key];
  if (!aiConfigured()) {
    throw new OnboardingGenerationError(
      'ai_not_configured',
      `Missing UI translation for ${lang}.${key} and AI_API_KEY is not set`,
      'ui_translate'
    );
  }

  const target = targetLanguageName(lang, customLocale);
  console.warn(`[onboarding-ui] missing static string — AI translate ${lang}.${key} → ${target}`);

  try {
    const { content } = await chatCompletion({
      system: `Translate UI copy to ${target}. Return ONLY the translated text. Keep {fee} and markdown (**bold**) unchanged. Sound natural for South African ${target} speakers.`,
      messages: [{ role: 'user', content: english }],
    });
    const translated = content.trim() || english;
    cache.set(ck, translated);
    return translated;
  } catch (e) {
    throw new OnboardingGenerationError(
      'ui_translate_failed',
      e instanceof Error ? e.message : `AI translate failed for ${lang}.${key}`,
      'ui_translate'
    );
  }
}

export async function translateUserFacingLines(
  lang: string,
  lines: string[],
  customLocale?: string
): Promise<string[]> {
  if (isScriptedChatLang(lang) || !lines.length) return lines;
  if (!aiConfigured()) {
    throw new OnboardingGenerationError(
      'ai_not_configured',
      'Chat translation requires AI_API_KEY',
      'chat_translate'
    );
  }
  const target = targetLanguageName(lang, customLocale);
  const { content } = await chatCompletion({
    system: `Translate each string to ${target}. Return JSON {"lines": string[]} with the same number of items. Keep URLs, prices (R99), and email-format examples unchanged.`,
    messages: [{ role: 'user', content: JSON.stringify(lines) }],
    jsonMode: true,
  });
  const parsed = JSON.parse(content) as { lines?: string[] };
  if (!Array.isArray(parsed.lines) || parsed.lines.length !== lines.length) {
    throw new OnboardingGenerationError(
      'chat_translate_failed',
      'Chat translation returned an invalid line count',
      'chat_translate'
    );
  }
  return parsed.lines;
}