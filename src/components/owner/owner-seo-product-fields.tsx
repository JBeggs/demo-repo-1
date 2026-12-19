'use client';

import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { ProductSeoEntry } from '@/lib/seo/page-seo';

export function OwnerSeoGooglePreview({
  title,
  description,
  url,
}: {
  title: string;
  description: string;
  url: string;
}) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-left">
      <p className="truncate text-xs text-[var(--muted)]">{url}</p>
      <p className="mt-0.5 truncate text-base text-[var(--accent)]">{title || 'Page title'}</p>
      <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)]">
        {description || 'Meta description preview'}
      </p>
    </div>
  );
}

export function OwnerSeoProductFields({
  entry,
  imageUrls,
  previewTitle,
  previewDescription,
  previewUrl,
  onChange,
  onSuggest,
  suggesting = false,
  suggestError = null,
  compact = false,
}: {
  entry: ProductSeoEntry;
  imageUrls: string[];
  previewTitle: string;
  previewDescription: string;
  previewUrl: string;
  onChange: (patch: Partial<ProductSeoEntry>) => void;
  onSuggest?: () => void;
  suggesting?: boolean;
  suggestError?: string | null;
  compact?: boolean;
}) {
  const titleLen = (entry.title || '').length;
  const descLen = (entry.description || '').length;

  return (
    <div className={`space-y-3 ${compact ? 'text-sm' : ''}`}>
      <div className="flex flex-wrap items-start gap-2">
        <label className="block min-w-0 flex-1">
          SEO title
          <Input
            className="mt-1"
            value={entry.title || ''}
            onChange={(e) => onChange({ title: e.target.value })}
          />
          <span
            className={`text-xs ${titleLen > 70 ? 'text-amber-700 dark:text-amber-400' : 'text-[var(--muted)]'}`}
          >
            {titleLen} / 70
          </span>
        </label>
        {onSuggest ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="mt-6 gap-1"
            disabled={suggesting}
            onClick={onSuggest}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {suggesting ? 'Suggesting…' : 'AI suggest'}
          </Button>
        ) : null}
      </div>
      {suggestError ? (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {suggestError}
        </p>
      ) : null}
      <label className="block">
        Meta description
        <Textarea
          className="mt-1"
          rows={compact ? 2 : 3}
          value={entry.description || ''}
          onChange={(e) => onChange({ description: e.target.value })}
        />
        <span
          className={`text-xs ${descLen > 160 ? 'text-amber-700 dark:text-amber-400' : 'text-[var(--muted)]'}`}
        >
          {descLen} / 160
        </span>
      </label>
      <label className="block">
        Social share image
        <select
          className="mt-1 w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm text-[var(--foreground)]"
          value={entry.ogImage || ''}
          onChange={(e) => onChange({ ogImage: e.target.value || undefined })}
        >
          <option value="">Product main image (default)</option>
          {imageUrls.map((url) => (
            <option key={url} value={url}>
              {url.length > 60 ? `${url.slice(0, 57)}…` : url}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm text-[var(--foreground)]">
        <input
          type="checkbox"
          checked={entry.noIndex === true}
          onChange={(e) => onChange({ noIndex: e.target.checked })}
        />
        Hide this product from search engines (noindex)
      </label>
      <OwnerSeoGooglePreview
        title={previewTitle}
        description={previewDescription}
        url={previewUrl}
      />
    </div>
  );
}