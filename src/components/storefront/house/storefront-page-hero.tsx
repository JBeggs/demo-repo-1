import Link from 'next/link';
import type { SiteConfig } from '@/lib/site-config';
import type { ResolvedPageHero } from '@/lib/seo/page-hero-content';
import { AppImage } from '@/components/ui/app-image';
import { cn } from '@/lib/utils';
import {
  houseHeroFallbackGradient,
  houseHeroOverlayGradient,
} from '@/lib/storefront/storefront-site';

export function StorefrontPageHero({
  config,
  hero,
  variant = 'compact',
  className,
}: {
  config: Pick<SiteConfig, 'brandColor' | 'secondaryColor'>;
  hero: ResolvedPageHero;
  variant?: 'banner' | 'compact';
  className?: string;
}) {
  const brandColor = config.brandColor || '#3B82F6';
  const secondary = config.secondaryColor || brandColor;
  const imageUrl = hero.imageUrl?.trim();

  if (variant === 'banner') {
    return (
      <section
        className={cn(
          'relative flex min-h-[20rem] flex-col justify-center overflow-hidden sm:min-h-[24rem]',
          className
        )}
      >
        <div className="absolute inset-0">
          {imageUrl ? (
            <AppImage src={imageUrl} alt="" fill className="object-cover" sizes="100vw" />
          ) : (
            <div
              className="absolute inset-0"
              style={{ background: houseHeroFallbackGradient(brandColor, secondary) }}
              aria-hidden
            />
          )}
          <div
            className="absolute inset-0"
            style={{ background: houseHeroOverlayGradient(brandColor, secondary) }}
            aria-hidden
          />
        </div>
        <div className="relative mx-auto w-full max-w-6xl px-4 py-14 text-[var(--surface)] md:py-20">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold md:text-5xl">{hero.heading}</h1>
            {hero.subline ? (
              <p className="mt-4 max-w-xl text-lg opacity-95 md:text-xl">{hero.subline}</p>
            ) : null}
            {hero.buttonLabel && hero.buttonHref ? (
              <Link
                href={hero.buttonHref}
                className="mt-8 inline-flex rounded-lg bg-[var(--surface)] px-6 py-3 text-sm font-semibold text-[var(--foreground)] shadow-md hover:bg-[var(--accent-soft)]"
              >
                {hero.buttonLabel}
              </Link>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  return (
    <header className={cn('mb-8 space-y-4', className)}>
      {imageUrl ? (
        <div className="relative aspect-[21/9] max-h-56 w-full overflow-hidden rounded-2xl border border-[var(--border)]">
          <AppImage src={imageUrl} alt="" fill className="object-cover" sizes="(max-width: 768px) 100vw, 720px" />
        </div>
      ) : null}
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)] sm:text-3xl">{hero.heading}</h1>
        {hero.subline ? (
          <p className="mt-2 max-w-2xl text-base text-[var(--muted)]">{hero.subline}</p>
        ) : null}
      </div>
    </header>
  );
}