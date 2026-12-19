'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export type HomeArticle = {
  id: string;
  slug: string;
  title: string;
  summary?: string | null;
};

export function HouseArticlesShelf({ articles }: { articles: HomeArticle[] }) {
  if (articles.length === 0) return null;
  return (
    <section className="bg-[var(--surface)] py-14">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mb-8 flex items-center justify-between gap-4">
          <h2 className="text-2xl font-bold text-[var(--foreground)]">From the journal</h2>
          <Link href="/blog" className="inline-flex items-center gap-1 text-sm font-medium text-[var(--muted)] hover:text-[var(--foreground)]">
            All articles <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {articles.slice(0, 3).map((article) => (
            <article key={article.id} className="rounded-xl border border-[var(--border)] p-5">
              <h3 className="text-lg font-semibold">
                <Link href={`/blog/${article.slug}`} className="hover:underline">
                  {article.title}
                </Link>
              </h3>
              {article.summary ? (
                <p className="mt-2 line-clamp-3 text-sm text-[var(--muted)]">{article.summary}</p>
              ) : null}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}