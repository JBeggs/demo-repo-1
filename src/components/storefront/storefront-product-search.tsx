'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { sfString } from '@/lib/i18n/storefront-ui';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

const DEFAULT_INPUT_ID = 'storefront-product-search';

export function StorefrontProductSearch({
  className,
  inputId = DEFAULT_INPUT_ID,
  placeholder,
  showSubmitButton = true,
  lang,
}: {
  className?: string;
  inputId?: string;
  placeholder?: string;
  showSubmitButton?: boolean;
  lang?: string | null;
}) {
  const uiLang = asScriptedChatLang(lang || 'en');
  const placeholderText = placeholder ?? sfString(uiLang, 'searchProductsPlaceholder');
  const router = useRouter();
  const [query, setQuery] = useState('');

  const submit = useCallback(
    (raw: string) => {
      const q = raw.trim();
      router.push(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
    },
    [router]
  );

  return (
    <form
      data-testid="storefront-product-search"
      className={cn('flex w-full min-w-0 items-stretch gap-2', className)}
      role="search"
      aria-label={sfString(uiLang, 'searchProductsAria')}
      onSubmit={(e) => {
        e.preventDefault();
        submit(query);
      }}
    >
      <label htmlFor={inputId} className="sr-only">
        {sfString(uiLang, 'searchProductsAria')}
      </label>
      <div className="relative min-w-0 flex-1">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--muted)]"
          aria-hidden
        />
        <input
          id={inputId}
          data-testid="storefront-product-search-input"
          type="search"
          name="q"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholderText}
          className="w-full min-h-11 rounded-lg border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-10 pr-3 text-base text-[var(--foreground)] placeholder:text-[var(--muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] md:min-h-10 md:text-sm"
        />
      </div>
      {showSubmitButton ? (
        <button
          type="submit"
          className="shrink-0 rounded-lg border border-[var(--border)] bg-[var(--accent-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] md:py-2"
        >
          {sfString(uiLang, 'searchSubmit')}
        </button>
      ) : null}
    </form>
  );
}