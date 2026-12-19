'use client';

import { useState } from 'react';
import type { SiteConfig } from '@/lib/site-config';
import { AppImage } from '@/components/ui/app-image';
import { houseHeroOverlayGradient, pickHeroImageSrc } from '@/lib/storefront/storefront-site';
import { StorefrontImagePlaceholder } from '@/components/storefront/storefront-image-placeholder';

export function HouseHeroBackdrop({
  config,
  imageUrl,
}: {
  config: Pick<SiteConfig, 'name' | 'heroImageUrl' | 'seo' | 'brandColor' | 'secondaryColor'>;
  imageUrl?: string;
}) {
  const brandColor = config.brandColor || '#3B82F6';
  const secondary = config.secondaryColor || brandColor;
  const heroSrc = imageUrl?.trim() || pickHeroImageSrc(config);
  const [failed, setFailed] = useState(false);
  const showPhoto = Boolean(heroSrc) && !failed;

  return (
    <div className="absolute inset-0">
      {showPhoto ? (
        <AppImage
          src={heroSrc!}
          alt=""
          fill
          className="object-cover"
          sizes="100vw"
          onError={() => setFailed(true)}
        />
      ) : (
        <StorefrontImagePlaceholder
          variant="hero"
          alt={`${config.name} homepage banner placeholder`}
          brandColor={brandColor}
          secondaryColor={secondary}
          className="absolute inset-0"
          iconClassName="h-14 w-14 opacity-90"
        />
      )}
      <div
        className="absolute inset-0"
        style={{ background: houseHeroOverlayGradient(brandColor, secondary) }}
        aria-hidden
      />
    </div>
  );
}