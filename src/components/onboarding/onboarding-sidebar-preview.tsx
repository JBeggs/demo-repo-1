'use client';

import { HOMEPAGE_LAYOUTS } from '@/config/store-layout-catalog';
import type { FooterVariantId, HeaderVariantId, StoreLayoutId } from '@/lib/site-config';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  OnboardingLayoutThumbnail,
  type LayoutThumbnailOwnerContent,
} from '@/components/onboarding/onboarding-layout-thumbnail';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { storeLayoutLabel } from '@/lib/i18n/onboarding-assistant-copy';

export function OnboardingSidebarPreview({
  layout,
  primary,
  accent,
  headerVariant = 'balanced',
  footerVariant = 'standard',
  ownerContent,
  lang,
  compactTitle,
  className,
}: {
  layout: StoreLayoutId;
  primary: string;
  accent?: string;
  headerVariant?: HeaderVariantId;
  footerVariant?: FooterVariantId;
  ownerContent?: LayoutThumbnailOwnerContent;
  lang?: string;
  /** Hide card chrome (e.g. inside mobile sheet which has its own header). */
  compactTitle?: boolean;
  className?: string;
}) {
  const entry = HOMEPAGE_LAYOUTS.find((l) => l.id === layout) ?? HOMEPAGE_LAYOUTS[0];
  const accentColor = accent || primary;
  const titleLang = lang || 'en';

  const thumbnail = (
    <OnboardingLayoutThumbnail
      layoutId={layout}
      colors={{ primary, accent: accentColor }}
      headerVariant={headerVariant}
      footerVariant={footerVariant}
      ownerContent={ownerContent}
      className="min-h-[220px] sm:min-h-[260px]"
    />
  );

  if (compactTitle) {
    return (
      <div className={className}>
        <p className="mb-2 text-xs text-[var(--muted)]">
          {storeLayoutLabel(titleLang, entry.id)}
          {ownerContent?.companyName ? ` · ${ownerContent.companyName}` : ''}
        </p>
        {thumbnail}
        <PreviewSwatches primary={primary} accentColor={accentColor} />
      </div>
    );
  }

  return (
    <Card className={`overflow-hidden border-[var(--border)] shadow-sm ${className ?? ''}`}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-[var(--foreground)]">
          {uiString(titleLang, 'reviewLivePreview')}
        </CardTitle>
        <p className="text-xs text-[var(--muted)]">
          {uiString(titleLang, 'previewLayoutSubtitle').replace(
            '{layout}',
            storeLayoutLabel(titleLang, entry.id)
          )}
        </p>
      </CardHeader>
      <CardContent>
        {thumbnail}
        <PreviewSwatches primary={primary} accentColor={accentColor} />
      </CardContent>
    </Card>
  );
}

function PreviewSwatches({ primary, accentColor }: { primary: string; accentColor: string }) {
  return (
    <div className="mt-2 flex gap-2" aria-hidden>
      <span
        className="h-3 w-3 rounded-full border border-[var(--border)]"
        style={{ backgroundColor: primary }}
      />
      <span
        className="h-3 w-3 rounded-full border border-[var(--border)]"
        style={{ backgroundColor: accentColor }}
      />
    </div>
  );
}