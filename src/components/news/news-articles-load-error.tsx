export function NewsArticlesLoadError({
  message,
  debugDetail,
}: {
  message: string;
  debugDetail?: string | null;
}) {
  return (
    <div
      role="alert"
      data-testid="news-articles-load-error"
      className="rounded-lg border border-amber-300/80 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
    >
      <p className="font-medium">{message}</p>
      {debugDetail && debugDetail !== message ? (
        <p className="mt-2 break-words font-mono text-xs text-amber-900 dark:text-amber-200">
          {debugDetail}
        </p>
      ) : null}
    </div>
  );
}