'use client';

import { createContext, useContext, type ReactNode } from 'react';

const StorefrontLangContext = createContext<string | undefined>(undefined);

/** Storefront language (site-config preferredLanguage) for client components deep in the tree. */
export function StorefrontLangProvider({ lang, children }: { lang?: string; children: ReactNode }) {
  return <StorefrontLangContext.Provider value={lang}>{children}</StorefrontLangContext.Provider>;
}

export function useStorefrontLang(): string | undefined {
  return useContext(StorefrontLangContext);
}