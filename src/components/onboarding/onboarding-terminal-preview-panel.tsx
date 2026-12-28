'use client';

import { Button } from '@/components/ui/button';
import { OnboardingSidebarPreview } from '@/components/onboarding/onboarding-sidebar-preview';
import { uiString } from '@/lib/i18n/onboarding-ui';
import type { StoreLayoutId } from '@/lib/site-config';
import type { ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import type { LayoutThumbnailOwnerContent } from '@/components/onboarding/onboarding-layout-thumbnail';

export function OnboardingTerminalPreviewPanel({
  open,
  onClose,
  lang,
  layout,
  primary,
  accent,
  headerVariant,
  footerVariant,
  ownerContent,
}: {
  open: boolean;
  onClose: () => void;
  lang: ScriptedChatLang;
  layout: StoreLayoutId;
  primary: string;
  accent: string;
  headerVariant: import('@/lib/site-config').HeaderVariantId;
  footerVariant: import('@/lib/site-config').FooterVariantId;
  ownerContent: LayoutThumbnailOwnerContent;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex min-w-0 max-w-full flex-col overflow-x-hidden bg-[var(--terminal-bg)] font-mono"
      data-testid="onboarding-terminal-preview-panel"
      role="dialog"
      aria-modal="true"
      aria-label={uiString(lang, 'terminalPreviewOpen')}
    >
      <div className="flex shrink-0 items-center justify-between border-b border-[var(--terminal-border)] px-3 py-2 sm:px-4">
        <p className="text-xs uppercase tracking-widest text-[var(--terminal-muted)]">
          {uiString(lang, 'terminalPreviewTitle')}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="min-h-11 h-11 text-xs uppercase tracking-wide"
          onClick={onClose}
        >
          {uiString(lang, 'terminalPreviewClose')}
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
        <OnboardingSidebarPreview
          layout={layout}
          primary={primary}
          accent={accent}
          headerVariant={headerVariant}
          footerVariant={footerVariant}
          ownerContent={ownerContent}
          lang={lang}
        />
      </div>
    </div>
  );
}