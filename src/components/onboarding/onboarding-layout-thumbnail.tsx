'use client';

import type { CSSProperties, ReactNode } from 'react';
import type { FooterVariantId, HeaderVariantId, StoreLayoutId } from '@/lib/site-config';
import { formatZarMoney } from '@/config/zar-format';
import { cn } from '@/lib/utils';
import { StoreChromeFooter, StoreChromeHeader } from '@/components/onboarding/onboarding-chrome-mini';

export type LayoutThumbnailColors = {
  primary: string;
  accent: string;
};

export type LayoutThumbnailOwnerContent = {
  companyName: string;
  logoDataUrl?: string;
  heroHeading?: string;
  heroIntro?: string;
  primaryCta?: string;
  products?: { name: string; price?: string; imageDataUrl?: string }[];
};

/** Mini full-page homepage wireframes for the layout picker (matches storefront layout families). */
export type LayoutThumbnailChrome = {
  headerVariant?: HeaderVariantId;
  footerVariant?: FooterVariantId;
};

export function OnboardingLayoutThumbnail({
  layoutId,
  colors,
  headerVariant = 'balanced',
  footerVariant = 'standard',
  ownerContent,
  className,
}: {
  layoutId: StoreLayoutId;
  colors: LayoutThumbnailColors;
  ownerContent?: LayoutThumbnailOwnerContent;
  className?: string;
} & LayoutThumbnailChrome) {
  const miniProps: MiniProps = {
    primary: colors.primary,
    accent: colors.accent,
    headerVariant,
    footerVariant,
    ownerContent,
  };
  return (
    <div
      className={cn(
        'flex h-full min-h-0 flex-col overflow-hidden rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]',
        className
      )}
      aria-hidden
    >
      {layoutId === 'modern' && <ModernMini {...miniProps} />}
      {layoutId === 'bold' && <BoldMini {...miniProps} />}
      {layoutId === 'minimal' && <MinimalMini {...miniProps} />}
      {layoutId === 'classic' && <ClassicMini {...miniProps} />}
      {layoutId === 'grid' && <GridMini {...miniProps} />}
      {layoutId === 'story' && <StoryMini {...miniProps} />}
    </div>
  );
}

type MiniProps = LayoutThumbnailColors &
  Required<LayoutThumbnailChrome> & { ownerContent?: LayoutThumbnailOwnerContent };

function LayoutChromeShell({
  colors,
  headerVariant,
  footerVariant,
  ownerContent,
  children,
}: Required<LayoutThumbnailChrome> & {
  colors: LayoutThumbnailColors;
  ownerContent?: LayoutThumbnailOwnerContent;
  children: ReactNode;
}) {
  return (
    <>
      <StoreChromeHeader
        variant={headerVariant}
        colors={colors}
        siteName={ownerContent?.companyName}
        logoSrc={ownerContent?.logoDataUrl}
      />
      {children}
      <StoreChromeFooter variant={footerVariant} />
    </>
  );
}

function OwnerHeroBlock({
  ownerContent,
  className,
  onGradient,
}: {
  ownerContent?: LayoutThumbnailOwnerContent;
  className?: string;
  onGradient?: boolean;
}) {
  const heading = ownerContent?.heroHeading;
  const intro = ownerContent?.heroIntro;
  if (!heading && !intro) {
    return (
      <div className={cn('space-y-0.5 text-center', className)}>
        <span className="mx-auto block h-1 w-2/3 rounded bg-[var(--foreground)]/25" />
        <span className="mx-auto block h-0.5 w-1/2 rounded bg-[var(--muted)]/40" />
      </div>
    );
  }
  const textCls = onGradient
    ? 'text-[var(--surface)]'
    : 'text-[var(--foreground)]';
  const mutedCls = onGradient ? 'text-[var(--surface)]/85' : 'text-[var(--muted)]';
  return (
    <div className={cn('space-y-0.5 px-1 text-center', className)}>
      {heading ? (
        <p className={cn('text-[7px] font-semibold leading-tight line-clamp-2', textCls)}>
          {heading}
        </p>
      ) : null}
      {intro ? (
        <p className={cn('text-[6px] leading-snug line-clamp-3', mutedCls)}>{intro}</p>
      ) : null}
    </div>
  );
}

function OwnerCtaButton({ label, color }: { label?: string; color: string }) {
  if (!label) return <MiniCta color={color} />;
  return (
    <span
      className="mx-auto block max-w-[90%] truncate rounded-full px-2 py-0.5 text-center text-[6px] font-semibold text-white"
      style={{ backgroundColor: color }}
    >
      {label}
    </span>
  );
}

function OwnerProductTiles({
  ownerContent,
  primary,
  accent,
  count = 4,
}: {
  ownerContent?: LayoutThumbnailOwnerContent;
  primary: string;
  accent: string;
  count?: number;
}) {
  const products = ownerContent?.products;
  const tiles = products?.length
    ? products.slice(0, count)
    : Array.from({ length: count }, () => ({
        name: '',
        price: undefined,
        imageDataUrl: undefined as string | undefined,
      }));

  return (
    <>
      {tiles.map((p, i) => (
        <div
          key={`${p.name}-${i}`}
          className="flex flex-col gap-0.5 rounded-lg border border-[var(--border)] p-1 shadow-sm"
          style={{ backgroundColor: `${accent}14` }}
        >
          {p.imageDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- tiny draft preview thumbnail
            <img
              src={p.imageDataUrl}
              alt=""
              className="aspect-[4/3] w-full rounded-md object-cover"
            />
          ) : (
            <div
              className="aspect-[4/3] rounded-md"
              style={{
                background: `linear-gradient(145deg, ${primary}22, ${accent}33)`,
              }}
            />
          )}
          {p.name ? (
            <span className="truncate text-[6px] font-medium text-[var(--foreground)]">
              {p.name}
            </span>
          ) : (
            <span className="h-0.5 w-3/4 rounded bg-[var(--foreground)]/15" />
          )}
          {p.price ? (
            <span className="text-[6px] text-[var(--muted)]">{formatZarMoney(p.price)}</span>
          ) : (
            <span className="h-0.5 w-2/3 rounded bg-[var(--foreground)]/15" />
          )}
        </div>
      ))}
    </>
  );
}

function ModernMini({
  primary,
  accent,
  headerVariant,
  footerVariant,
  ownerContent,
}: MiniProps) {
  const colors = { primary, accent };
  return (
    <LayoutChromeShell
      colors={colors}
      headerVariant={headerVariant}
      footerVariant={footerVariant}
      ownerContent={ownerContent}
    >
      <ShellMain className="flex flex-1 flex-col gap-1.5 p-1.5">
        <OwnerHeroBlock ownerContent={ownerContent} />
        <OwnerCtaButton label={ownerContent?.primaryCta} color={primary} />
        <div className="grid flex-1 grid-cols-2 gap-1">
          <OwnerProductTiles ownerContent={ownerContent} primary={primary} accent={accent} />
        </div>
      </ShellMain>
    </LayoutChromeShell>
  );
}

function BoldMini({
  primary,
  accent,
  headerVariant,
  footerVariant,
  ownerContent,
}: MiniProps) {
  const colors = { primary, accent };
  return (
    <LayoutChromeShell
      colors={colors}
      headerVariant={headerVariant}
      footerVariant={footerVariant}
      ownerContent={ownerContent}
    >
      <ShellMain className="flex flex-1 flex-col">
        <div
          className="flex flex-[1.1] flex-col justify-end gap-1 px-2 pb-2 pt-3 shadow-inner"
          style={{
            background: `linear-gradient(135deg, ${primary} 0%, ${accent}99 100%)`,
          }}
        >
          <OwnerHeroBlock ownerContent={ownerContent} onGradient />
          <OwnerCtaButton label={ownerContent?.primaryCta} color={primary} />
        </div>
        <div className="grid flex-1 grid-cols-2 gap-1 p-1.5">
          <OwnerProductTiles count={2} ownerContent={ownerContent} primary={primary} accent={accent} />
        </div>
      </ShellMain>
    </LayoutChromeShell>
  );
}

function MinimalMini({
  primary,
  accent,
  headerVariant,
  footerVariant,
  ownerContent,
}: MiniProps) {
  const colors = { primary, accent };
  return (
    <LayoutChromeShell
      colors={colors}
      headerVariant={headerVariant}
      footerVariant={footerVariant}
      ownerContent={ownerContent}
    >
      <ShellMain className="flex flex-1 flex-col gap-2 px-2 py-3">
        <span className="h-0.5 w-1/4 rounded bg-[var(--foreground)]/30" />
        <span className="h-1 w-3/5 rounded bg-[var(--foreground)]/20" />
        <span className="h-0.5 w-full rounded bg-[var(--border)]" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-0.5 border-b border-[var(--border)] pb-1.5">
            <span className="block h-0.5 w-full rounded bg-[var(--muted)]/35" />
            <span className="block h-0.5 w-4/5 rounded bg-[var(--muted)]/25" />
          </div>
        ))}
        <div className="mt-auto grid grid-cols-2 gap-2">
          {[0, 1].map((i) => (
            <div key={i} className="border-b border-[var(--border)] pb-1">
              <div className="mb-0.5 aspect-[3/2] bg-[var(--muted)]/15" />
              <span className="block h-0.5 w-1/2 rounded" style={{ backgroundColor: `${primary}55` }} />
            </div>
          ))}
        </div>
      </ShellMain>
    </LayoutChromeShell>
  );
}

function ClassicMini({
  primary,
  accent,
  headerVariant,
  footerVariant,
  ownerContent,
}: MiniProps) {
  const colors = { primary, accent };
  return (
    <LayoutChromeShell
      colors={colors}
      headerVariant={headerVariant}
      footerVariant={footerVariant}
      ownerContent={ownerContent}
    >
      <ShellMain className="flex flex-1 flex-col gap-1 p-1">
        <span className="h-0.5 w-1/3 rounded bg-[var(--muted)]/40" />
        <ImgGrid
          cols={4}
          rows={2}
          gap="gap-0.5"
          cardClass="rounded-sm border border-[var(--border)]"
          showPrice
          primary={primary}
          accent={accent}
        />
      </ShellMain>
    </LayoutChromeShell>
  );
}

function GridMini({
  primary,
  accent,
  headerVariant,
  footerVariant,
  ownerContent,
}: MiniProps) {
  const colors = { primary, accent };
  const tiles = [
    { h: 'h-6', col: 0 },
    { h: 'h-3', col: 0 },
    { h: 'h-4', col: 1 },
    { h: 'h-5', col: 1 },
    { h: 'h-3', col: 2 },
    { h: 'h-5', col: 2 },
  ];
  return (
    <LayoutChromeShell
      colors={colors}
      headerVariant={headerVariant}
      footerVariant={footerVariant}
      ownerContent={ownerContent}
    >
      <ShellMain className="flex flex-1 flex-col gap-1 p-1">
        {ownerContent?.heroHeading ? (
          <OwnerHeroBlock ownerContent={ownerContent} className="py-0.5" />
        ) : (
          <SplitHeroMini primary={primary} accent={accent} />
        )}
        <div className="grid flex-1 grid-cols-3 gap-0.5">
          {[0, 1, 2].map((col) => (
            <div key={col} className="flex flex-col gap-0.5">
              {tiles
                .filter((t) => t.col === col)
                .map((t, i) => (
                  <div
                    key={i}
                    className={cn('w-full rounded-md', t.h)}
                    style={{ backgroundColor: i % 2 ? `${accent}33` : `${primary}28` }}
                  />
                ))}
            </div>
          ))}
        </div>
      </ShellMain>
    </LayoutChromeShell>
  );
}

function StoryMini({
  primary,
  accent,
  headerVariant,
  footerVariant,
  ownerContent,
}: MiniProps) {
  const colors = { primary, accent };
  return (
    <LayoutChromeShell
      colors={colors}
      headerVariant={headerVariant}
      footerVariant={footerVariant}
      ownerContent={ownerContent}
    >
      <ShellMain className="flex flex-1 flex-col gap-1 p-1">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={cn(
              'flex flex-1 items-stretch gap-1 rounded-lg border-l-2 p-0.5',
              i % 2 === 0 ? 'flex-row' : 'flex-row-reverse'
            )}
            style={{ borderColor: primary }}
          >
            <div
              className="min-h-[14px] w-2/5 rounded-md"
              style={{ backgroundColor: i % 2 ? `${accent}40` : `${primary}35` }}
            />
            <div className="flex flex-1 flex-col justify-center gap-0.5 py-0.5">
              <span className="h-0.5 w-full rounded bg-[var(--foreground)]/25" />
              <span className="h-0.5 w-4/5 rounded bg-[var(--muted)]/35" />
              <span className="h-0.5 w-3/5 rounded bg-[var(--muted)]/25" />
            </div>
          </div>
        ))}
      </ShellMain>
    </LayoutChromeShell>
  );
}

function ShellMain({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <main className={cn('min-h-0', className)}>{children}</main>;
}

function MiniCta({ color }: { color: string }) {
  return (
    <span
      className="mx-auto block h-1.5 w-10 rounded-full"
      style={{ backgroundColor: color }}
    />
  );
}

function SplitHeroMini({ primary, accent }: LayoutThumbnailColors) {
  return (
    <div className="grid h-5 grid-cols-2 gap-0.5">
      <div className="rounded bg-[var(--muted)]/20" />
      <div className="rounded" style={{ backgroundColor: `${accent}55` }} />
    </div>
  );
}

function ImgGrid({
  cols,
  rows,
  gap,
  cardClass,
  showPrice,
  primary,
  accent,
}: {
  cols: number;
  rows: number;
  gap: string;
  cardClass: string;
  showPrice?: boolean;
  primary: string;
  accent: string;
}) {
  const count = cols * rows;
  return (
    <div className={cn('grid flex-1', gap)} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={cn('flex flex-col', cardClass)}>
          <div
            className="aspect-square w-full bg-[var(--muted)]/22"
            style={{ backgroundColor: i % 3 === 0 ? `${primary}20` : undefined }}
          />
          {showPrice && (
            <span
              className="mt-0.5 h-0.5 w-2/3 rounded"
              style={{ backgroundColor: `${accent}88` }}
            />
          )}
        </div>
      ))}
    </div>
  );
}