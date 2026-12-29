'use client';

import type { SiteBlueprint } from '@/lib/server/site-clone-analyzer';

function BlueprintRow({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <p className="min-w-0 break-words text-sm">
      <span className="font-medium text-[var(--foreground)]">{label}:</span>{' '}
      <span className="text-[var(--muted)]">{value}</span>
    </p>
  );
}

export function SiteCloneBlueprintPreview({
  blueprint,
  omitSourceCopy = false,
}: {
  blueprint: SiteBlueprint;
  /** When true, hide scraped body copy and contact (visual/structure reference only). */
  omitSourceCopy?: boolean;
}) {
  const pageCount = blueprint.pages?.length ?? 0;

  return (
    <div
      className="min-w-0 space-y-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4"
      data-testid="site-clone-blueprint-preview"
    >
      {!omitSourceCopy && (
        <>
          <BlueprintRow label="Title" value={blueprint.title} />
          <BlueprintRow label="Description" value={blueprint.metaDescription} />
        </>
      )}

      {pageCount > 0 && (
        <div className="min-w-0 text-sm">
          <p className="font-medium text-[var(--foreground)]">
            Crawled pages ({pageCount})
          </p>
          <ul className="mt-1 max-h-40 space-y-1 overflow-y-auto text-[var(--muted)]">
            {blueprint.pages.map((page) => (
              <li key={page.url} className="min-w-0 break-words">
                <span className="font-mono text-xs text-[var(--foreground)]">{page.path}</span>
                {page.title ? (
                  <span className="text-[var(--muted)]"> — {page.title}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      )}

      {blueprint.crawlErrors?.length > 0 && (
        <div
          className="min-w-0 rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] p-3 text-sm"
          role="status"
        >
          <p className="font-medium text-[var(--foreground)]">Some pages could not be fetched</p>
          <ul className="mt-1 space-y-1 text-[var(--muted)]">
            {blueprint.crawlErrors.map((err) => {
              let path = err.url;
              try {
                path = new URL(err.url).pathname || '/';
              } catch {
                // keep full URL when parsing fails
              }
              const detail = err.message.startsWith(path)
                ? err.message
                : err.message.replace(err.url, '').replace(/^\s*for\s*/i, '').trim() || err.message;
              return (
                <li key={err.url} className="min-w-0 break-words">
                  <span className="font-mono text-xs text-[var(--foreground)]">{path}</span>
                  <span className="text-[var(--muted)]"> — {detail}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {blueprint.navItems.length > 0 && (
        <BlueprintRow label="Nav" value={blueprint.navItems.join(' · ')} />
      )}

      {blueprint.headings.length > 0 && (
        <div className="min-w-0 text-sm">
          <span className="font-medium text-[var(--foreground)]">Home headings:</span>
          <ul className="mt-1 ml-3 space-y-0.5 text-[var(--muted)]">
            {blueprint.headings.slice(0, 5).map((h, i) => (
              <li key={i} className="break-words" style={{ marginLeft: `${(h.level - 1) * 12}px` }}>
                {h.text}
              </li>
            ))}
          </ul>
        </div>
      )}

      {!omitSourceCopy && blueprint.pages?.[0]?.bodyText && (
        <div className="min-w-0 text-sm">
          <span className="font-medium text-[var(--foreground)]">Home content preview:</span>
          <p className="mt-1 line-clamp-4 text-[var(--muted)]">{blueprint.pages[0].bodyText}</p>
        </div>
      )}

      {!omitSourceCopy &&
        (blueprint.contactInfo.emails.length > 0 ||
          blueprint.contactInfo.phones.length > 0 ||
          blueprint.contactInfo.socialLinks.length > 0) && (
        <div className="min-w-0 space-y-1 text-sm">
          <p className="font-medium text-[var(--foreground)]">Contact detected</p>
          {blueprint.contactInfo.emails.length > 0 && (
            <BlueprintRow label="Email" value={blueprint.contactInfo.emails.join(', ')} />
          )}
          {blueprint.contactInfo.phones.length > 0 && (
            <BlueprintRow label="Phone" value={blueprint.contactInfo.phones.join(', ')} />
          )}
          {blueprint.contactInfo.socialLinks.length > 0 && (
            <BlueprintRow
              label="Social"
              value={blueprint.contactInfo.socialLinks.slice(0, 3).join(', ')}
            />
          )}
        </div>
      )}

      {blueprint.colorHints.length > 0 && (
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
          <span className="font-medium text-[var(--foreground)]">Colours:</span>
          {blueprint.colorHints.slice(0, 5).map((c, i) => (
            <span key={i} className="inline-flex max-w-full items-center gap-1">
              <span
                className="inline-block h-3 w-3 shrink-0 rounded-full border border-[var(--border)]"
                style={{ backgroundColor: c }}
              />
              <span className="truncate text-xs text-[var(--muted)]">{c}</span>
            </span>
          ))}
        </div>
      )}

      {blueprint.layoutHints.length > 0 && (
        <BlueprintRow label="Layout" value={blueprint.layoutHints.join(', ')} />
      )}
    </div>
  );
}