import type { ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import { imageUploadLimitsHint } from '@/lib/i18n/image-upload-messages';

export function ImageUploadLimitsHint({
  id,
  lang = 'en',
  className = 'text-xs text-[var(--muted)]',
}: {
  id: string;
  lang?: ScriptedChatLang;
  className?: string;
}) {
  return (
    <p id={id} className={className} data-testid="image-upload-limits">
      {imageUploadLimitsHint(lang)}
    </p>
  );
}