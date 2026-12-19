'use client';

import { useEffect } from 'react';

/** Sets document lang from published site config (item 20). */
export function StorefrontDocumentLang({ lang }: { lang?: string | null }) {
  useEffect(() => {
    const code = (lang || 'en').trim() || 'en';
    document.documentElement.lang = code;
  }, [lang]);
  return null;
}