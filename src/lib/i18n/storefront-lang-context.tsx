'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import { storefrontLang } from '@/lib/i18n/storefront-ui';
import type { SiteConfig } from '@/lib/site-config';

const StorefrontLangContext = createContext<ScriptedChatLang>('en');

export function StorefrontLangProvider({
  lang,
  children,
}: {
  lang: ScriptedChatLang;
  children: ReactNode;
}) {
  return (
    <StorefrontLangContext.Provider value={lang}>{children}</StorefrontLangContext.Provider>
  );
}

export function useStorefrontLang(): ScriptedChatLang {
  return useContext(StorefrontLangContext);
}

export function storefrontLangFromConfig(config: SiteConfig): ScriptedChatLang {
  return storefrontLang(config);
}