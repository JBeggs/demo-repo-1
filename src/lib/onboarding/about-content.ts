import { localizeOnboardingOption } from '@/lib/i18n/onboarding-option-copy';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import { aboutHeading } from './onboarding-page-content';
import type { OnboardingState } from './types';

/**
 * The About body that gets published (content/about.md and the About story section): the About
 * intro the owner saw and approved, in the wizard language. When there is no About intro it is the
 * description in the wizard language — never the canonical English option text ("Home & garden").
 */
export function aboutContentForState(state: OnboardingState): string | undefined {
  const intro = state.pageContent?.about?.intro?.trim();
  if (intro) return intro;
  const description = state.description?.trim();
  return description ? localizeOnboardingOption(description, state.chatLanguage) : undefined;
}

/** content/about.md: heading in the site language, then the About body. */
export function aboutMarkdown(language: string | undefined, name: string, body: string): string {
  return `# ${aboutHeading(asScriptedChatLang(language), name)}\n\n${body}\n`;
}
