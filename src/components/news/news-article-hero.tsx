'use client';

import { useState } from 'react';
import { AppImage } from '@/components/ui/app-image';
import { StorefrontImagePlaceholder } from '@/components/storefront/storefront-image-placeholder';
import { cn } from '@/lib/utils';

export function NewsArticleHero({
  src,
  title,
  brandColor,
  variant = 'article',
  priority = false,
  secondaryColor,
}: {
  src?: string;
  title: string;
  brandColor: string;
  variant?: 'article' | 'card';
  priority?: boolean;
  secondaryColor?: string;
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src?.trim()) && !failed;
  const placeholderAlt = `${title} — article image placeholder`;

  if (variant === 'card') {
    return (
      <div className="relative min-h-[14rem] w-full min-w-0 overflow-hidden bg-[var(--surface)]">
        {showImage ? (
          <AppImage
            src={src!}
            alt=""
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            priority={priority}
            className="object-cover"
            onError={() => setFailed(true)}
          />
        ) : (
          <StorefrontImagePlaceholder
            variant="news"
            alt={placeholderAlt}
            brandColor={brandColor}
            secondaryColor={secondaryColor}
            className="min-h-[14rem]"
          />
        )}
      </div>
    );
  }

  if (showImage) {
    return (
      <AppImage
        src={src!}
        alt=""
        width={1200}
        height={630}
        priority={priority}
        className={cn('mt-6 w-full max-w-full rounded-xl object-cover')}
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <StorefrontImagePlaceholder
      variant="news"
      alt={placeholderAlt}
      brandColor={brandColor}
      secondaryColor={secondaryColor}
      className="mt-6 min-h-[12rem] rounded-xl md:min-h-[16rem]"
    />
  );
}