'use client';

import type { ReactNode } from 'react';
import { ImageIcon, Newspaper, Package2 } from 'lucide-react';
import { monogramFromName, houseHeroFallbackGradient } from '@/lib/storefront/storefront-site';
import { cn } from '@/lib/utils';

export type StorefrontImagePlaceholderVariant = 'product' | 'hero' | 'news' | 'logo';

export function storefrontPlaceholderGradient(
  brandColor: string,
  secondaryColor?: string
): string {
  const secondary = secondaryColor?.trim() || brandColor;
  return houseHeroFallbackGradient(brandColor, secondary);
}

export function StorefrontImagePlaceholder({
  variant,
  alt,
  brandColor = '#6366f1',
  secondaryColor,
  monogramName,
  className,
  iconClassName = 'h-10 w-10',
  children,
}: {
  variant: StorefrontImagePlaceholderVariant;
  alt: string;
  brandColor?: string;
  secondaryColor?: string;
  monogramName?: string;
  className?: string;
  iconClassName?: string;
  children?: ReactNode;
}) {
  const gradient = storefrontPlaceholderGradient(brandColor, secondaryColor);
  const icon =
    variant === 'product' ? (
      <Package2 className={cn(iconClassName, 'text-[var(--foreground)]')} aria-hidden />
    ) : variant === 'news' ? (
      <Newspaper className={cn(iconClassName, 'text-[var(--foreground)]')} aria-hidden />
    ) : variant === 'hero' ? (
      <ImageIcon className={cn(iconClassName, 'text-[var(--foreground)]')} aria-hidden />
    ) : null;
  const monogram =
    variant === 'logo' ? (
      <span className="text-sm font-bold tracking-wide text-[var(--surface)] md:text-base">
        {monogramFromName(monogramName || alt)}
      </span>
    ) : null;

  return (
    <div
      role="img"
      aria-label={alt}
      className={cn(
        'relative flex h-full w-full items-center justify-center overflow-hidden',
        'ring-1 ring-[var(--border)]/40',
        className
      )}
      style={{ background: gradient }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: `radial-gradient(circle at 20% 20%, color-mix(in srgb, ${brandColor} 55%, transparent), transparent 55%), radial-gradient(circle at 80% 70%, color-mix(in srgb, ${secondaryColor || brandColor} 40%, transparent), transparent 50%)`,
        }}
        aria-hidden
      />
      <div className="relative z-[1] flex flex-col items-center justify-center gap-2 p-4 text-center">
        {monogram ?? icon}
        {children ? (
          <p className="max-w-[14rem] text-xs font-medium text-[var(--foreground)] sm:text-sm">{children}</p>
        ) : null}
      </div>
    </div>
  );
}