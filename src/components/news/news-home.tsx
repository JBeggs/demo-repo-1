import Link from 'next/link';
import { BreakingNewsBar } from './breaking-news-bar';
import type { NewsArticle } from '@/lib/news/article-types';
import type { SiteConfig } from '@/lib/site-config';
import { StoreBrandLogo } from '@/components/storefront/house/store-brand-logo';
import { NewsletterSignup } from '@/components/storefront/newsletter-signup';
import { featureConsentAccepted } from '@/lib/commerce/feature-consent';
import { NewsEmptyPanel } from '@/components/news/news-empty-panel';
import { NewsArticleHero } from '@/components/news/news-article-hero';
import { StorefrontImagePlaceholder } from '@/components/storefront/storefront-image-placeholder';
import { AppImage } from '@/components/ui/app-image';
import { NewsCategoryLabel } from '@/components/news/news-category-label';
import { resolveStorefrontPageHero } from '@/lib/seo/page-hero-content';
import { StorefrontPageHero } from '@/components/storefront/house/storefront-page-hero';

function formatDate(iso?: string) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' });
}

function ArticleCard({
  article,
  brandColor,
  layout = 'row',
}: {
  article: NewsArticle;
  brandColor: string;
  layout?: 'row' | 'grid';
}) {
  return (
    <Link
      href={`/articles/${article.slug}`}
      className={
        layout === 'grid'
          ? 'group flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]'
          : 'group block py-4'
      }
    >
      {layout === 'grid' ? (
        <div className="media-placeholder relative aspect-[16/10] overflow-hidden">
          {article.hero_image_url ? (
            <AppImage
              src={article.hero_image_url}
              alt=""
              fill
              sizes="(max-width: 640px) 100vw, 33vw"
              className="object-cover transition group-hover:scale-[1.02]"
            />
          ) : (
            <StorefrontImagePlaceholder
              variant="news"
              alt={`${article.title} — article image placeholder`}
              brandColor={article.category?.color || brandColor}
              className="absolute inset-0"
            />
          )}
        </div>
      ) : null}
      <div className={layout === 'grid' ? 'p-4' : ''}>
        {article.category ? (
          <NewsCategoryLabel
            name={article.category.name}
            color={article.category.color || brandColor}
          />
        ) : null}
        <p className={`font-semibold group-hover:underline ${layout === 'grid' ? 'mt-1 text-lg' : ''}`}>
          {article.title}
        </p>
        {layout === 'row' && article.excerpt ? (
          <p className="mt-1 text-sm text-[var(--muted)] line-clamp-2">{article.excerpt}</p>
        ) : null}
        <p className="mt-2 text-xs text-[var(--muted)]">
          {article.author_name}
          {article.published_at ? ` · ${formatDate(article.published_at)}` : ''}
        </p>
      </div>
    </Link>
  );
}

export function NewsHomeView({
  config,
  articles,
  breakingHeadline,
}: {
  config: SiteConfig;
  articles: NewsArticle[];
  breakingHeadline?: string;
}) {
  const brandColor = config.brandColor || '#DC2626';
  const sorted = [...articles].sort(
    (a, b) => new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime()
  );
  const lead = sorted.find((a) => a.is_featured) || sorted[0];
  const latest = sorted.filter((a) => a.id !== lead?.id).slice(0, 6);
  const sections = config.news?.sections || [];
  const showNewsletter = featureConsentAccepted(config, 'newsletter_signup');
  const breakingArticle = sorted.find((a) => a.is_breaking_news);
  const barHeadline =
    breakingHeadline?.trim() ||
    breakingArticle?.title ||
    '';

  return (
    <div className="w-full max-w-full min-w-0 space-y-12 overflow-x-hidden">
      {barHeadline ? (
        <BreakingNewsBar
          headline={barHeadline}
          brandColor={brandColor}
          href={breakingArticle ? `/articles/${breakingArticle.slug}` : undefined}
        />
      ) : null}

      <StorefrontPageHero
        config={config}
        hero={resolveStorefrontPageHero(config, 'home')}
        variant="banner"
        className="rounded-2xl"
      />

      <CoverageIntro config={config} brandColor={brandColor} />

      {!sorted.length ? (
        <NewsEmptyPanel
          title="No stories published yet"
          body="When you publish articles from Newsroom, your lead story and latest headlines will appear here."
        />
      ) : (
        <>
          {lead ? (
            <section className="w-full max-w-full overflow-hidden rounded-2xl border border-[var(--border)]">
              <div className="grid min-w-0 gap-0 lg:grid-cols-2">
                <Link href={`/articles/${lead.slug}`} className="block min-w-0">
                  <NewsArticleHero
                    src={lead.hero_image_url}
                    title={lead.title}
                    brandColor={brandColor}
                    variant="card"
                    priority
                  />
                </Link>
                <Link
                  href={`/articles/${lead.slug}`}
                  className="group flex min-w-0 flex-col justify-center p-6 sm:p-8"
                >
                  {lead.category ? (
                    <NewsCategoryLabel
                      name={lead.category.name}
                      color={lead.category.color || brandColor}
                    />
                  ) : null}
                  <h2 className="mt-2 break-words text-2xl font-bold leading-snug group-hover:underline sm:text-3xl">
                    {lead.title}
                  </h2>
                  {lead.excerpt ? (
                    <p className="mt-3 break-words text-[var(--muted)]">{lead.excerpt}</p>
                  ) : null}
                  <p className="mt-4 text-sm text-[var(--muted)]">
                    {lead.author_name}
                    {lead.published_at ? ` · ${formatDate(lead.published_at)}` : ''}
                  </p>
                </Link>
              </div>
            </section>
          ) : null}

          {latest.length > 0 ? (
            <section>
              <h3 className="text-xl font-bold">Latest</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {latest.map((a) => (
                  <ArticleCard key={a.id} article={a} brandColor={brandColor} layout="grid" />
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}

      {sections.length > 0 ? (
        <div className="space-y-10">
          {sections.map((section) => {
            const inSection = sorted
              .filter((a) => a.category?.slug === section.slug)
              .slice(0, 3);
            return (
              <section key={section.slug}>
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-xl font-bold">{section.name}</h3>
                  <Link
                    href={`/category/${section.slug}`}
                    className="text-sm font-medium"
                    style={{ color: brandColor }}
                  >
                    View all
                  </Link>
                </div>
                {inSection.length ? (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {inSection.map((a) => (
                      <ArticleCard key={a.id} article={a} brandColor={brandColor} layout="grid" />
                    ))}
                  </div>
                ) : (
                  <div className="mt-4">
                    <NewsEmptyPanel
                      title={`No ${section.name} stories yet`}
                      body="Published articles in this section will show here."
                    />
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : null}

      {showNewsletter ? <NewsletterSignup brandColor={brandColor} /> : null}
    </div>
  );
}

function CoverageIntro({ config, brandColor }: { config: SiteConfig; brandColor: string }) {
  const coverage = config.news?.coverageAreas?.trim();
  if (!coverage && !config.description?.trim()) return null;
  return (
    <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
      <StoreBrandLogo
        src={config.logoUrl}
        name={config.name}
        brandColor={brandColor}
        variant="header"
        className="h-14 w-14"
        monogramClassName="h-14 w-14"
      />
      <div>
        {coverage ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">Coverage</p>
            <p className="mt-1 break-words text-lg font-medium">{coverage}</p>
          </>
        ) : (
          <p className="text-[var(--muted)]">{config.description}</p>
        )}
      </div>
    </div>
  );
}