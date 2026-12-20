import Link from 'next/link';
import { Mail, MapPin, Phone } from 'lucide-react';
import type { SiteConfig } from '@/lib/site-config';
import { buildAboutPageSections } from '@/lib/storefront/about-page-content';
import { AppImage } from '@/components/ui/app-image';
import { cn } from '@/lib/utils';
import { sfString, storefrontLang } from '@/lib/i18n/storefront-ui';
import { localizeOnboardingOption } from '@/lib/i18n/onboarding-option-copy';

function AboutGalleryThumb({ src, layout }: { src: string; layout: 'mobile-row' | 'desktop-row' }) {
  const desktop = layout === 'desktop-row';
  return (
    <div
      data-testid="about-gallery-thumb"
      className={cn(
        'relative overflow-hidden rounded-xl border border-[var(--border)]',
        desktop ? 'size-[7.5rem] shrink-0 sm:size-32' : 'aspect-[4/3] min-h-0 min-w-0 flex-1'
      )}
    >
      <AppImage
        src={src}
        alt=""
        fill
        className="object-cover"
        sizes={desktop ? '128px' : '(max-width: 1024px) 33vw, 14rem'}
      />
    </div>
  );
}

export function HouseAboutPage({
  config,
  galleryImageUrls = [],
}: {
  config: SiteConfig;
  galleryImageUrls?: string[];
}) {
  const { hero, sections, featureImageUrl, galleryImageUrls: images } = buildAboutPageSections(
    config,
    galleryImageUrls
  );
  const lang = storefrontLang(config);
  const brandColor = config.brandColor || '#3B82F6';
  const heroImages = images.slice(0, 3);
  const featureSrc = featureImageUrl?.trim() || heroImages[0];
  const desktopGalleryRow = featureSrc ? heroImages.filter((src) => src !== featureSrc) : heroImages;

  return (
    <article className="mx-auto w-full max-w-5xl space-y-8 sm:space-y-10">
      <div
        className={cn(
          featureSrc &&
            'lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(12rem,20rem)] lg:items-center lg:gap-8'
        )}
      >
        <div className="space-y-4">
          {hero.imageUrl?.trim() ? (
            <div className="relative aspect-[21/9] max-h-56 w-full overflow-hidden rounded-2xl border border-[var(--border)] lg:hidden">
              <AppImage
                src={hero.imageUrl}
                alt=""
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 720px"
              />
            </div>
          ) : null}
          <div>
            <h1 className="text-2xl font-bold text-[var(--foreground)] sm:text-3xl">{hero.heading}</h1>
            {hero.subline ? (
              <p className="mt-2 max-w-2xl text-base text-[var(--muted)]">{hero.subline}</p>
            ) : null}
          </div>
          {heroImages.length > 0 ? (
            <div className="flex flex-row gap-2 lg:hidden">
              {heroImages.map((src, index) => (
                <AboutGalleryThumb key={`${index}-${src.slice(0, 32)}`} src={src} layout="mobile-row" />
              ))}
            </div>
          ) : null}
          {desktopGalleryRow.length > 0 ? (
            <div
              className="hidden flex-row flex-wrap gap-3 lg:flex"
              data-testid="about-desktop-gallery"
            >
              {desktopGalleryRow.map((src, index) => (
                <AboutGalleryThumb
                  key={`lg-${index}-${src.slice(0, 32)}`}
                  src={src}
                  layout="desktop-row"
                />
              ))}
            </div>
          ) : null}
        </div>
        {featureSrc ? (
          <div
            className="relative hidden aspect-[4/3] min-h-0 w-full overflow-hidden rounded-xl border border-[var(--border)] lg:block"
            data-testid="about-feature-image"
          >
            <AppImage src={featureSrc} alt="" fill className="object-cover" sizes="20rem" />
          </div>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {sections.map((section) => {
          if (section.id === 'story' || section.id === 'values') {
            return (
              <section
                key={section.id}
                aria-labelledby={`about-${section.id}-heading`}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6"
              >
                <h2
                  id={`about-${section.id}-heading`}
                  className="text-lg font-semibold text-[var(--foreground)] sm:text-xl"
                >
                  {section.title}
                </h2>
                <p className="mt-3 whitespace-pre-wrap text-base leading-relaxed text-[var(--foreground)]">
                  {section.body}
                </p>
              </section>
            );
          }

          return (
            <section
              key={section.id}
              aria-labelledby="about-visit-heading"
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6 lg:col-span-2"
            >
              <h2 id="about-visit-heading" className="text-lg font-semibold text-[var(--foreground)] sm:text-xl">
                {section.title}
              </h2>
              <ul className="mt-4 space-y-3 text-sm sm:text-base">
                {section.addressLine ? (
                  <li className="flex gap-3 break-words text-[var(--foreground)]">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[var(--muted)]" aria-hidden />
                    <span>{localizeOnboardingOption(section.addressLine, lang) || section.addressLine}</span>
                  </li>
                ) : null}
                {section.hours ? (
                  <li className="break-words text-[var(--foreground)]">
                    <span className="font-semibold">{sfString(lang, 'aboutHoursLabel')} </span>
                    <span className="text-[var(--muted)]">{section.hours}</span>
                  </li>
                ) : null}
                {section.email ? (
                  <li>
                    <a
                      href={`mailto:${section.email}`}
                      className="inline-flex min-h-11 max-w-full items-center gap-2 break-all rounded-lg text-[var(--foreground)] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                    >
                      <Mail className="h-5 w-5 shrink-0 text-[var(--muted)]" aria-hidden />
                      {section.email}
                    </a>
                  </li>
                ) : null}
                {section.phone ? (
                  <li>
                    <a
                      href={`tel:${section.phone.replace(/\s/g, '')}`}
                      className="inline-flex min-h-11 items-center gap-2 rounded-lg text-[var(--foreground)] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                    >
                      <Phone className="h-5 w-5 shrink-0 text-[var(--muted)]" aria-hidden />
                      {section.phone}
                    </a>
                  </li>
                ) : null}
              </ul>
              {section.social.length > 0 ? (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {section.social.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="inline-flex min-h-11 items-center rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--accent-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                        style={{ borderColor: `${brandColor}33` }}
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          );
        })}
      </div>
    </article>
  );
}