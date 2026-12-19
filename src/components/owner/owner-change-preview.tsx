'use client';

import { useId } from 'react';
import type { OwnerChangeSet } from '@/lib/server/owner-change-schema';

type Article = NonNullable<OwnerChangeSet['articles']>[number];

/** Plain text of an HTML draft. The preview never renders the model's HTML. */
export function articleDraftText(html: string): string {
  return html
    .replace(/<\/(p|h[1-6]|li|ul|ol)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** True when applying the change set builds and deploys the site. Hero text alone is saved straight to the settings. */
export function changeSetDeploys(changeSet: OwnerChangeSet): boolean {
  const others = Object.entries(changeSet).filter(([key]) => key !== 'summary' && key !== 'pageHeroes');
  return !changeSet.pageHeroes || others.some(([, v]) => v !== undefined);
}

/** Hero text, About story and tagline: changes the owner can read as plain text. */
function onlyPageText(changeSet: OwnerChangeSet): boolean {
  const sc = changeSet.siteConfig;
  const siteTextOnly = !sc || Object.entries(sc).every(([k, v]) => v === undefined || k === 'about' || k === 'tagline');
  const others = Object.entries(changeSet).filter(
    ([key]) => key !== 'summary' && key !== 'pageHeroes' && key !== 'siteConfig'
  );
  const hasText = Boolean(changeSet.pageHeroes) || Boolean(sc?.about || sc?.tagline);
  return hasText && siteTextOnly && others.every(([, v]) => v === undefined);
}

function onlyArticles(changeSet: OwnerChangeSet): boolean {
  const others = Object.entries(changeSet).filter(([key]) => key !== 'summary' && key !== 'articles');
  return Boolean(changeSet.articles?.length) && others.every(([, v]) => v === undefined);
}

function HeroField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-medium text-[var(--foreground)]">{label}</dt>
      <dd className="break-words text-[var(--foreground)]">
        {value} {label === 'Heading' || label === 'Subline' || label === 'Tagline' ? <span className="whitespace-nowrap text-[var(--muted)]">({value.length} characters)</span> : null}
      </dd>
    </div>
  );
}

function ArticlePreview({
  article,
  index,
  onStatus,
}: {
  article: Article;
  index: number;
  onStatus: (status: Article['status']) => void;
}) {
  const statusId = useId();
  const text = articleDraftText(article.content);
  const excerpt = article.excerpt?.trim();
  return (
    <div data-testid={`owner-blog-preview-${index}`} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
      <h3 className="break-words text-base font-semibold text-[var(--foreground)]">{article.title}</h3>
      {excerpt ? (
        <p className="mt-1 text-sm text-[var(--muted)]">
          {excerpt} <span className="whitespace-nowrap">({excerpt.length} characters)</span>
        </p>
      ) : null}
      {article.tags?.length ? (
        <ul className="mt-2 flex flex-wrap gap-2" aria-label="Tags">
          {article.tags.map((tag) => (
            <li key={tag} className="rounded-full border border-[var(--border)] px-2 py-0.5 text-xs text-[var(--foreground)]">
              {tag}
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-2 break-all text-xs text-[var(--muted)]">
        {article.heroImageUrl ? `Cover image: ${article.heroImageUrl}` : 'No cover image yet. A post without one shows a coloured placeholder.'}
      </p>
      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-medium text-[var(--accent)]">Read the draft</summary>
        <p className="mt-2 max-h-60 overflow-y-auto whitespace-pre-wrap break-words text-sm text-[var(--foreground)]">{text}</p>
      </details>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label htmlFor={statusId} className="text-sm font-medium text-[var(--foreground)]">
          Save as
        </label>
        <select
          id={statusId}
          value={article.status}
          onChange={(e) => onStatus(e.target.value as Article['status'])}
          className="min-h-11 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] md:min-h-9"
        >
          <option value="draft">Draft (not shown on your site)</option>
          <option value="published">Published (shown on your Blog page)</option>
        </select>
      </div>
    </div>
  );
}

/** What the owner reviews before Apply. Blog posts read like posts; every other change keeps the plain JSON view. */
export function OwnerChangeSetPreview({
  changeSet,
  onChange,
}: {
  changeSet: OwnerChangeSet;
  onChange: (next: OwnerChangeSet) => void;
}) {
  if (onlyPageText(changeSet)) {
    const sc = changeSet.siteConfig;
    return (
      <div className="mt-3 space-y-3">
        {sc?.tagline ? (
          <div data-testid="owner-tagline-preview" className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 text-sm">
            <HeroField label="Tagline" value={sc.tagline} />
          </div>
        ) : null}
        {sc?.about ? (
          <div data-testid="owner-about-preview" className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-xs font-semibold uppercase text-[var(--muted)]">About story (new)</p>
            <p className="mt-2 max-h-60 overflow-y-auto whitespace-pre-wrap break-words text-sm text-[var(--foreground)]">{sc.about}</p>
            <p className="mt-2 text-xs text-[var(--muted)]">{sc.about.split(/\s+/).filter(Boolean).length} words</p>
          </div>
        ) : null}
        {Object.entries(changeSet.pageHeroes ?? {}).map(([page, hero]) => (
          <div key={page} data-testid={`owner-hero-preview-${page}`} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-xs font-semibold uppercase text-[var(--muted)]">{page} page hero</p>
            <dl className="mt-2 space-y-2 text-sm">
              {hero.heading ? <HeroField label="Heading" value={hero.heading} /> : null}
              {hero.subline ? <HeroField label="Subline" value={hero.subline} /> : null}
              {hero.buttonLabel ? <HeroField label="Button label" value={hero.buttonLabel} /> : null}
              {hero.buttonHref ? <HeroField label="Button link" value={hero.buttonHref} /> : null}
              {hero.imageUrl ? <HeroField label="Hero image" value={hero.imageUrl} /> : null}
            </dl>
          </div>
        ))}
        <p className="text-xs text-[var(--muted)]">
          {changeSetDeploys(changeSet)
            ? 'Applying this deploys your site, which takes a minute or two.'
            : 'Saved straight to your site when you apply. Nothing is deployed.'}
        </p>
      </div>
    );
  }
  if (!onlyArticles(changeSet)) {
    return (
      <pre className="mt-2 max-h-40 overflow-auto text-xs text-amber-950 dark:text-amber-50">
        {JSON.stringify(changeSet, null, 2)}
      </pre>
    );
  }
  const articles = changeSet.articles ?? [];
  return (
    <div className="mt-3 space-y-3">
      {articles.map((article, i) => (
        <ArticlePreview
          key={i}
          article={article}
          index={i}
          onStatus={(status) =>
            onChange({
              ...changeSet,
              articles: articles.map((a, j) => (j === i ? { ...a, status } : a)),
            })
          }
        />
      ))}
    </div>
  );
}
