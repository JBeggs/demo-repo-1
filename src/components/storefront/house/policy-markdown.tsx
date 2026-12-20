export function PolicyMarkdown({ body }: { body: string }) {
  const blocks = body.split(/\n\n+/);
  return (
    <div className="prose prose-neutral mx-auto max-w-3xl dark:prose-invert">
      {blocks.map((block, i) => {
        const trimmed = block.trim();
        if (trimmed.startsWith('# ')) {
          return (
            <h1 key={i} className="text-3xl font-bold text-[var(--foreground)]">
              {trimmed.replace(/^#\s+/, '')}
            </h1>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h2 key={i} className="mt-8 text-xl font-semibold text-[var(--foreground)]">
              {trimmed.replace(/^##\s+/, '')}
            </h2>
          );
        }
        if (trimmed.startsWith('**') && trimmed.includes('**')) {
          const m = trimmed.match(/^\*\*(.+?)\*\*\s*([\s\S]*)$/);
          if (m) {
            return (
              <div key={i} className="mt-4">
                <p className="font-semibold text-[var(--foreground)]">{m[1]}</p>
                {m[2] ? <p className="mt-1 text-[var(--muted)]">{m[2]}</p> : null}
              </div>
            );
          }
        }
        return (
          <p key={i} className="mt-4 whitespace-pre-wrap text-[var(--muted)]">
            {trimmed}
          </p>
        );
      })}
    </div>
  );
}