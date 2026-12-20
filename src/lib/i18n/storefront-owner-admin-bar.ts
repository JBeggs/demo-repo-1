import { asScriptedChatLang, type ScriptedChatLang } from './scripted-chat-lang';
import type { StorefrontOwnerNavId } from '@/lib/storefront/storefront-owner-nav';

export type OwnerAdminBarNavId = Extract<
  StorefrontOwnerNavId,
  'dashboard' | 'editor' | 'products' | 'orders' | 'settings'
>;

const COPY: Record<
  'ownerLabel' | 'navAria' | OwnerAdminBarNavId,
  Record<ScriptedChatLang, string>
> = {
  ownerLabel: {
    en: 'Owner',
    af: 'Eienaar',
    zu: 'Umninim',
    xh: 'Umnini',
  },
  navAria: {
    en: 'Owner administration',
    af: 'Eienaarsadministrasie',
    zu: 'Ukuphatha komunini',
    xh: 'Ulawulo lomnini',
  },
  dashboard: {
    en: 'Dashboard',
    af: 'Kontroleskerm',
    zu: 'Ibhodi',
    xh: 'Ibhodi',
  },
  editor: {
    en: 'Edit site',
    af: 'Wysig werf',
    zu: 'Hlela isayithi',
    xh: 'Hlela isayithi',
  },
  products: {
    en: 'Products',
    af: 'Produkte',
    zu: 'Imikhiqizo',
    xh: 'Imveliso',
  },
  orders: {
    en: 'Orders',
    af: 'Bestellings',
    zu: 'Ama-oda',
    xh: 'Ii-odolo',
  },
  settings: {
    en: 'Settings',
    af: 'Instellings',
    zu: 'Izilungiselelo',
    xh: 'Iisetingi',
  },
};

export function ownerAdminBarString(
  lang: string | undefined,
  key: keyof typeof COPY
): string {
  const scripted = asScriptedChatLang(lang);
  return COPY[key][scripted];
}