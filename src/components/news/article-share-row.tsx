'use client';

import Link from 'next/link';
import {
  buildFacebookShareUrl,
  buildTwitterShareUrl,
  buildLinkedInShareUrl,
  openShareWindow,
} from '@/lib/share';

export function ArticleShareRow({ title, url }: { title: string; url: string }) {
  const encoded = encodeURIComponent(url);
  const text = encodeURIComponent(title);
  return (
    <div className="flex flex-wrap gap-2 border-t border-[var(--border)] pt-6">
      <span className="w-full text-sm font-medium text-[var(--muted)]">Share</span>
      <button
        type="button"
        className="rounded-lg border px-3 py-1.5 text-sm"
        onClick={() => openShareWindow(buildFacebookShareUrl(url))}
      >
        Facebook
      </button>
      <button
        type="button"
        className="rounded-lg border px-3 py-1.5 text-sm"
        onClick={() => openShareWindow(buildTwitterShareUrl(title, url))}
      >
        X
      </button>
      <button
        type="button"
        className="rounded-lg border px-3 py-1.5 text-sm"
        onClick={() => openShareWindow(buildLinkedInShareUrl(url))}
      >
        LinkedIn
      </button>
      <Link
        href={`/composer?headline=${text}&url=${encoded}`}
        className="rounded-lg border border-dashed px-3 py-1.5 text-sm"
      >
        Auto social post
      </Link>
    </div>
  );
}