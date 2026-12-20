import Link from 'next/link';

export function BreakingNewsBar({
  headline,
  href,
}: {
  headline: string;
  /** Kept for call-site compatibility; bar uses theme tokens for readable contrast. */
  brandColor?: string;
  href?: string;
}) {
  if (!headline.trim()) return null;
  const inner = (
    <>
      <span className="shrink-0 font-bold uppercase tracking-wide text-red-800 dark:text-red-200">
        Breaking
      </span>
      <span className="min-w-0 truncate">{headline}</span>
    </>
  );
  return (
    <div className="w-full max-w-full min-w-0 overflow-hidden border-b border-red-200 bg-red-50 text-sm text-red-900 dark:border-red-900/50 dark:bg-red-950/45 dark:text-red-100">
      <div className="flex w-full min-w-0 items-center gap-3 py-2">
        {href ? (
          <Link
            href={href}
            className="flex min-w-0 flex-1 items-center gap-3 text-red-900 hover:underline dark:text-red-100 dark:hover:text-white"
          >
            {inner}
          </Link>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-3">{inner}</div>
        )}
      </div>
    </div>
  );
}