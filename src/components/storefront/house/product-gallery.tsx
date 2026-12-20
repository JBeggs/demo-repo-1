'use client';

import { useState } from 'react';
import { AppImage } from '@/components/ui/app-image';
import { cn } from '@/lib/utils';
import { StorefrontImagePlaceholder } from '@/components/storefront/storefront-image-placeholder';

export function ProductGallery({
  images,
  name,
  brandColor,
}: {
  images: string[];
  name: string;
  brandColor: string;
}) {
  const list = [...new Set(images.map((u) => u.trim()).filter(Boolean))];
  const [active, setActive] = useState(0);
  const main = list[active] || null;

  return (
    <div className="space-y-3">
      <div className="media-placeholder relative aspect-square overflow-hidden rounded-2xl">
        {main ? (
          <AppImage src={main} alt={name} fill className="object-cover" />
        ) : (
          <StorefrontImagePlaceholder
            variant="product"
            alt={`${name} — illustrative placeholder`}
            brandColor={brandColor}
            className="absolute inset-0"
          />
        )}
      </div>
      {list.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {list.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setActive(i)}
              className={cn(
                'relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2',
                i === active ? 'border-[var(--foreground)]' : 'border-transparent opacity-70'
              )}
            >
              <AppImage src={src} alt="" fill className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}