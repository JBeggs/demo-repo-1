'use client';

import { useState } from 'react';
import { AppImage } from '@/components/ui/app-image';
import { trimBrandImageSrc } from '@/lib/storefront/storefront-site';
import { StorefrontImagePlaceholder } from '@/components/storefront/storefront-image-placeholder';
import { cn } from '@/lib/utils';

export function StoreBrandLogo({
  src,
  name,
  brandColor,
  className,
  monogramClassName,
  width = 48,
  height = 48,
  variant = 'header',
}: {
  src?: string | null;
  name: string;
  brandColor?: string;
  className?: string;
  monogramClassName?: string;
  width?: number;
  height?: number;
  variant?: 'header' | 'footer';
}) {
  const [failed, setFailed] = useState(false);
  const resolved = trimBrandImageSrc(src);
  const showMonogram = !resolved || failed;

  if (showMonogram) {
    return (
      <StorefrontImagePlaceholder
        variant="logo"
        alt={`${name} logo`}
        monogramName={name}
        brandColor={brandColor || '#6366f1'}
        className={cn('shrink-0 rounded-md', monogramClassName, className)}
      />
    );
  }

  return (
    <AppImage
      src={resolved}
      alt={`${name} logo`}
      width={width}
      height={height}
      className={cn('shrink-0 rounded-md object-cover', className)}
      onError={() => setFailed(true)}
    />
  );
}