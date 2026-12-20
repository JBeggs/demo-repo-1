'use client';

import type { ReactNode } from 'react';
import { CartProvider } from '@/components/cart/cart-provider';
import { CartToastProvider } from '@/components/cart/cart-toast-provider';
import { CustomerAuthProvider } from '@/lib/customer-auth/customer-auth-context';
import { StorefrontLangProvider } from '@/lib/i18n/storefront-lang-context';
import type { ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

export function StorefrontProviders({
  children,
  cartEnabled = false,
  lang = 'en',
}: {
  children: ReactNode;
  cartEnabled?: boolean;
  lang?: ScriptedChatLang;
}) {
  return (
    <StorefrontLangProvider lang={lang}>
      <CustomerAuthProvider>
        <CartProvider cartEnabled={cartEnabled}>
          <CartToastProvider>{children}</CartToastProvider>
        </CartProvider>
      </CustomerAuthProvider>
    </StorefrontLangProvider>
  );
}