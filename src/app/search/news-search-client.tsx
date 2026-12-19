'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';

type SearchHit = { slug: string; title: string; excerpt: string };

export function NewsSearchClient() {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);

  const canSearch = useMemo(() => q.trim().length >= 2, [q]);

  async function runSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!canSearch) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/news/search?q=${encodeURIComponent(q.trim())}`);
      const data = (await res.json()) as { results: SearchHit[] };
      setHits(data.results || []);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <h1 className="text-3xl font-bold">Search</h1>
      <form onSubmit={runSearch} className="mt-4 flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search headlines…"
          className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
        />
        <button
          type="submit"
          disabled={!canSearch || loading}
          className="rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          style={{ backgroundColor: 'var(--brand, #2563EB)' }}
        >
          {loading ? '…' : 'Search'}
        </button>
      </form>
      <ul className="mt-6 space-y-4">
        {hits.map((h) => (
          <li key={h.slug}>
            <Link href={`/articles/${h.slug}`} className="font-medium hover:underline">
              {h.title}
            </Link>
            <p className="text-sm text-[var(--muted)]">{h.excerpt}</p>
          </li>
        ))}
      </ul>
      {!loading && canSearch && hits.length === 0 ? (
        <p className="mt-6 text-sm text-[var(--muted)]">No matching stories.</p>
      ) : null}
    </>
  );
}