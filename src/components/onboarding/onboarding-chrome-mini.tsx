'use client';

import type { CSSProperties, ReactNode } from 'react';
import type { FooterVariantId, HeaderVariantId } from '@/lib/site-config';
import { cn } from '@/lib/utils';

export type ChromeMiniColors = { primary: string; accent: string };

export function StoreChromeHeader({
  variant,
  colors,
  className,
  siteName,
  logoSrc,
}: {
  variant: HeaderVariantId;
  colors: ChromeMiniColors;
  className?: string;
  siteName?: string;
  logoSrc?: string;
}) {
  const { primary } = colors;
  const navPills = (
    <span className="flex gap-0.5" aria-hidden>
      {[0, 1, 2].map((i) => (
        <span key={i} className="h-0.5 w-2 rounded bg-[var(--surface)]/75" />
      ))}
    </span>
  );
  const logo = siteName || logoSrc ? (
    <span className="flex min-w-0 max-w-[70%] items-center gap-0.5">
      {logoSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoSrc}
          alt=""
          className="h-2.5 w-2.5 shrink-0 rounded-sm object-contain"
        />
      ) : (
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--surface)]/90" />
      )}
      {siteName ? (
        <span className="truncate text-[7px] font-semibold leading-tight text-[var(--surface)]">
          {siteName}
        </span>
      ) : (
        <span className="h-0.5 w-4 rounded bg-[var(--surface)]/80" />
      )}
    </span>
  ) : (
    <span className="flex items-center gap-0.5">
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--surface)]/90" />
      <span className="h-0.5 w-4 rounded bg-[var(--surface)]/80" />
    </span>
  );

  if (variant === 'centered') {
    return (
      <header
        className={cn('flex flex-col items-center gap-0.5 px-1.5 py-1.5', className)}
        style={{ backgroundColor: primary }}
      >
        {logoSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoSrc} alt="" className="h-3 w-3 rounded-sm object-contain" />
        ) : (
          <span className="h-2 w-2 rounded-full bg-[var(--surface)]/90" />
        )}
        {siteName ? (
          <span className="max-w-full truncate text-center text-[7px] font-semibold text-[var(--surface)]">
            {siteName}
          </span>
        ) : (
          <span className="h-0.5 w-5 rounded bg-[var(--surface)]/85" />
        )}
        {navPills}
      </header>
    );
  }

  if (variant === 'compact') {
    return (
      <header
        className={cn('flex items-center justify-between px-1.5 py-0.5', className)}
        style={{ backgroundColor: primary }}
      >
        <span className="h-1 w-1 rounded-full bg-[var(--surface)]/90" />
        {navPills}
      </header>
    );
  }

  if (variant === 'split') {
    return (
      <header
        className={cn('flex items-center justify-between px-1.5 py-1', className)}
        style={{ backgroundColor: primary }}
      >
        {logo}
        {navPills}
      </header>
    );
  }

  // balanced — logo row + nav row
  return (
    <header
      className={cn('flex flex-col gap-0.5 px-1.5 py-1', className)}
      style={{ backgroundColor: primary }}
    >
      {logo}
      {navPills}
    </header>
  );
}

export function StoreChromeFooter({
  variant,
  className,
}: {
  variant: FooterVariantId;
  className?: string;
}) {
  if (variant === 'minimal') {
    return (
      <footer
        className={cn(
          'mt-auto border-t border-[var(--border)] px-1.5 py-1 text-center',
          className
        )}
      >
        <span className="mx-auto block h-0.5 w-2/3 rounded bg-[var(--muted)]/40" />
      </footer>
    );
  }

  if (variant === 'columns') {
    return (
      <footer className={cn('mt-auto border-t border-[var(--border)] px-1.5 py-1', className)}>
        <div className="mb-0.5 grid grid-cols-3 gap-0.5">
          {[0, 1, 2].map((col) => (
            <div key={col} className="space-y-0.5">
              <span className="block h-0.5 w-full rounded bg-[var(--foreground)]/25" />
              <span className="block h-0.5 w-4/5 rounded bg-[var(--muted)]/35" />
              <span className="block h-0.5 w-3/5 rounded bg-[var(--muted)]/25" />
            </div>
          ))}
        </div>
        <span className="block h-0.5 w-1/3 rounded bg-[var(--muted)]/30" />
      </footer>
    );
  }

  // standard
  return (
    <footer className={cn('mt-auto border-t border-[var(--border)] px-1.5 py-1', className)}>
      <div className="flex items-center justify-between gap-1">
        <span className="h-0.5 w-1/3 rounded bg-[var(--muted)]/35" />
        <span
          className="h-2 w-1/3 rounded border border-[var(--border)]"
          style={{ backgroundColor: 'var(--background)' }}
        />
      </div>
    </footer>
  );
}

export function ChromeVariantFrame({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex h-full min-h-[44px] flex-col overflow-hidden rounded-md border border-[var(--border)] bg-[var(--background)]',
        className
      )}
      aria-hidden
    >
      {children}
    </div>
  );
}
