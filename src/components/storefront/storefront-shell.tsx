'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Loader2, Mail, MessageCircle } from 'lucide-react';
import { StorefrontFrame } from '@/components/storefront/storefront-frame';
import { ContactForm } from '@/components/storefront/contact-form';
import { featureConsentAccepted } from '@/lib/commerce/feature-consent';
import { resolveIntegrationsForSite } from '@/lib/commerce/resolve-storefront';
import { publicApi } from '@/lib/api';
import type { SiteConfig } from '@/lib/site-config';
import type { Category, Product } from '@/lib/types';
import { HouseHomeHero } from '@/components/storefront/house/house-home-hero';
import {
  HouseCategoryShelves,
  buildCategoryShelves,
} from '@/components/storefront/house/house-category-shelves';
import { HouseArticlesShelf, type HomeArticle } from '@/components/storefront/house/house-articles-shelf';
import { HouseCommunityBand } from '@/components/storefront/house/house-community-band';
import { articlesPromoEnabled, communityBandEnabled } from '@/lib/storefront/storefront-site';
import { NewsArticlesLoadError } from '@/components/news/news-articles-load-error';
import { primaryProductListImage, productGalleryImageUrls } from '@/lib/products/product-gallery-urls';
import { resolveStorefrontPageHero } from '@/lib/seo/page-hero-content';
import { StorefrontPageHero } from '@/components/storefront/house/storefront-page-hero';
import { HouseAboutPage } from '@/components/storefront/house/house-about-page';
import { HouseShopCatalog } from '@/components/storefront/house/house-shop-catalog';
import { STOREFRONT_MAIN_CLASS } from '@/lib/storefront/storefront-layout';
import { storefrontSettings } from '@/lib/storefront/storefront-settings';
import { mailtoOrderHref, whatsappOrderHref } from '@/lib/store/order-enquiry-message';
import { cn } from '@/lib/utils';
import { sfString, storefrontLang } from '@/lib/i18n/storefront-ui';

type View = 'home' | 'shop' | 'about' | 'contact';

interface StorefrontShellProps {
  config: SiteConfig;
  view: View;
  demoSlug?: string;
  homeArticles?: HomeArticle[];
  hasArticles?: boolean;
  articlesPromoError?: { message: string; debugDetail: string | null } | null;
  cartEnabled?: boolean;
  initialProducts?: Product[];
  initialCategories?: Category[];
}

export function StorefrontShell({
  config,
  view,
  demoSlug,
  homeArticles = [],
  hasArticles = false,
  articlesPromoError = null,
  cartEnabled = false,
  initialProducts,
  initialCategories,
}: StorefrontShellProps) {
  const brandColor = config.brandColor || '#3B82F6';
  const slug = demoSlug || config.companySlug;
  const searchParams = useSearchParams();
  const searchQuery = view === 'shop' ? (searchParams.get('q') || '').trim().toLowerCase() : '';
  const categorySlug = view === 'shop' ? searchParams.get('category') : null;

  const [products, setProducts] = useState<Product[]>(initialProducts ?? []);
  const [categories, setCategories] = useState<Category[]>(initialCategories ?? []);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(!(initialProducts && initialProducts.length > 0));
  const demoNoImages = Boolean(config.demoStorefrontNoImages);
  const integrations = resolveIntegrationsForSite(config);
  const contactFormOn = featureConsentAccepted(config, 'storefront_contact_form');
  const bookingsOn =
    featureConsentAccepted(config, 'calcom_bookings') && Boolean(integrations.calcomUrl);
  const storefront = storefrontSettings(config);

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      return;
    }
    if (initialProducts && initialProducts.length > 0) {
      setLoading(false);
      return;
    }
    (async () => {
      setLoading(true);
      try {
        const [p, c] = await Promise.all([
          publicApi.getProducts(slug, { demoNoImages }),
          publicApi.getCategories(slug),
        ]);
        setProducts(p);
        setCategories(c);
      } finally {
        setLoading(false);
      }
    })();
  }, [slug, demoNoImages, initialProducts]);

  useEffect(() => {
    if (!categorySlug || !categories.length) {
      setSelectedCategory(null);
      return;
    }
    const match = categories.find((c) => c.slug === categorySlug || c.id === categorySlug);
    setSelectedCategory(match?.id ?? null);
  }, [categorySlug, categories]);

  const shelves = useMemo(
    () => buildCategoryShelves(products, categories),
    [products, categories]
  );

  const heroFallbackImage = useMemo(() => {
    for (const product of products) {
      const url = productGalleryImageUrls(product)[0] || primaryProductListImage(product);
      if (url?.trim()) return url.trim();
    }
    return undefined;
  }, [products]);

  const productCategoryId = (p: Product) =>
    typeof p.category === 'string' ? p.category : p.category?.id;

  const filtered = useMemo(() => {
    let list = products;
    if (selectedCategory) {
      list = list.filter((p) => productCategoryId(p) === selectedCategory);
    }
    if (searchQuery) {
      list = list.filter((p) => {
        const haystack = `${p.name} ${p.description || ''}`.toLowerCase();
        return haystack.includes(searchQuery);
      });
    }
    return list;
  }, [products, searchQuery, selectedCategory]);

  const mainClass = view === 'home' ? 'flex-1 p-0' : `${STOREFRONT_MAIN_CLASS} flex-1 py-10`;

  return (
    <StorefrontFrame
      config={config}
      activeNav={view}
      mainClassName={mainClass}
      hasArticles={hasArticles}
      cartEnabled={cartEnabled}
    >
      {view === 'home' && (
        <>
          <HouseHomeHero config={config} fallbackImageUrl={heroFallbackImage} />
          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--muted)]" aria-hidden />
            </div>
          ) : (
            <HouseCategoryShelves
              shelves={shelves}
              brandColor={brandColor}
              cartEnabled={cartEnabled}
              lang={config.preferredLanguage}
            />
          )}
          {articlesPromoEnabled(config) ? (
            articlesPromoError ? (
              <NewsArticlesLoadError
                message={articlesPromoError.message}
                debugDetail={articlesPromoError.debugDetail}
              />
            ) : (
              <HouseArticlesShelf articles={homeArticles} />
            )
          ) : null}
          {communityBandEnabled(config) ? <HouseCommunityBand config={config} /> : null}
        </>
      )}

      {(view === 'shop' || view === 'about' || view === 'contact') && (
        <>
          {view === 'shop' && (
            <section className="mx-auto w-full max-w-6xl">
              <StorefrontPageHero
                config={config}
                hero={resolveStorefrontPageHero(config, 'shop')}
                variant="compact"
              />
              {searchQuery ? (
                <p className="mb-4 text-sm text-[var(--muted)]">
                  {sfString(storefrontLang(config), 'shopSearchResultsFor', { q: searchParams.get('q') ?? '' })}
                  {' · '}
                  <Link href="/shop" className="text-[var(--accent)] underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]">
                    {sfString(storefrontLang(config), 'shopClearSearch')}
                  </Link>
                </p>
              ) : null}
              {categories.length > 0 && (
                <div className="mb-6 flex flex-wrap gap-2">
                  <CategoryChip
                    active={!selectedCategory}
                    brandColor={brandColor}
                    onClick={() => setSelectedCategory(null)}
                  >
                    {sfString(storefrontLang(config), 'shopFilterAll')}
                  </CategoryChip>
                  {categories.map((cat) => (
                    <CategoryChip
                      key={cat.id}
                      active={selectedCategory === cat.id}
                      brandColor={brandColor}
                      onClick={() => setSelectedCategory(cat.id)}
                    >
                      {cat.name}
                    </CategoryChip>
                  ))}
                </div>
              )}
              {loading ? (
                <div className="flex justify-center py-16">
                  <Loader2 className="h-8 w-8 animate-spin text-[var(--muted)]" aria-hidden />
                </div>
              ) : (
                <HouseShopCatalog
                  products={filtered}
                  categories={categories}
                  brandColor={brandColor}
                  cartEnabled={cartEnabled}
                  groupByCategory={!searchQuery && !selectedCategory}
                  lang={config.preferredLanguage}
                />
              )}
            </section>
          )}

          {view === 'about' ? (
            <HouseAboutPage
              config={config}
              galleryImageUrls={products
                .map((p) => productGalleryImageUrls(p)[0] || primaryProductListImage(p))
                .filter((u) => Boolean(u?.trim()))}
            />
          ) : null}

          {view === 'contact' && (
            <ContactSection
              config={config}
              brandColor={brandColor}
              contactFormOn={contactFormOn}
              bookingsOn={bookingsOn}
              calcomUrl={integrations.calcomUrl}
              hours={storefront.contactHours}
              responseNote={storefront.contactResponseNote}
            />
          )}
        </>
      )}
    </StorefrontFrame>
  );
}

function CategoryChip({
  children,
  active,
  brandColor,
  onClick,
}: {
  children: React.ReactNode;
  active: boolean;
  brandColor: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-full px-3 py-1 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
        active
          ? 'text-[var(--surface)]'
          : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]'
      )}
      style={active ? { backgroundColor: brandColor } : undefined}
    >
      {children}
    </button>
  );
}

function ContactSection({
  config,
  brandColor,
  contactFormOn,
  bookingsOn,
  calcomUrl,
  hours,
  responseNote,
}: {
  config: SiteConfig;
  brandColor: string;
  contactFormOn: boolean;
  bookingsOn: boolean;
  calcomUrl?: string;
  hours?: string;
  responseNote?: string;
}) {
  const uiLang = storefrontLang(config);
  const greeting = resolveStorefrontPageHero(config, 'contact');
  const waHref = config.contact.phone
    ? whatsappOrderHref(config.contact.phone, sfString(uiLang, 'contactWhatsAppGreeting', { name: config.name }))
    : null;
  const mailHref = config.contact.email
    ? mailtoOrderHref(config.contact.email, `Question for ${config.name}`)
    : null;

  return (
    <section className="mx-auto max-w-lg space-y-6">
      <StorefrontPageHero config={config} hero={greeting} variant="compact" />
      <div className="flex flex-col gap-2 sm:flex-row">
        {waHref ? (
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold text-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            style={{ backgroundColor: brandColor }}
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            {sfString(uiLang, 'contactWhatsApp')}
          </a>
        ) : null}
        {mailHref ? (
          <a
            href={mailHref}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm font-semibold text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            <Mail className="h-4 w-4" aria-hidden />
            {sfString(uiLang, 'contactSendEmail')}
          </a>
        ) : null}
      </div>
      {hours?.trim() ? (
        <p className="text-sm text-[var(--foreground)]">
          <span className="font-semibold">{sfString(uiLang, 'aboutHoursLabel')} </span>
          {hours.trim()}
        </p>
      ) : null}
      {responseNote?.trim() ? (
        <p className="text-sm text-[var(--muted)]">{responseNote.trim()}</p>
      ) : null}
      {contactFormOn ? (
        <ContactForm brandColor={brandColor} lang={config.preferredLanguage} />
      ) : null}
      {bookingsOn && calcomUrl ? (
        <div className="pt-4">
          <h3 className="text-lg font-semibold text-[var(--foreground)]">
            {sfString(uiLang, 'contactBookTime')}
          </h3>
          <iframe
            title={sfString(uiLang, 'contactCalTitle')}
            src={calcomUrl}
            className="mt-3 h-[480px] w-full rounded-xl border border-[var(--border)]"
          />
        </div>
      ) : null}
    </section>
  );
}