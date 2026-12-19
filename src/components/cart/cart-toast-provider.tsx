'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ShoppingBag } from 'lucide-react';
import { sfString } from '@/lib/i18n/storefront-ui';
import { useStorefrontLang } from '@/lib/i18n/storefront-lang-context';

type CartToastContextValue = {
  notifyAdded: (productName: string) => void;
};

const CartToastContext = createContext<CartToastContextValue | null>(null);

export function CartToastProvider({ children }: { children: ReactNode }) {
  const lang = useStorefrontLang();
  const [visible, setVisible] = useState(false);
  const [label, setLabel] = useState('');
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notifyAdded = useCallback((productName: string) => {
    setLabel(productName);
    setVisible(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setVisible(false), 2800);
  }, []);

  const value = useMemo(() => ({ notifyAdded }), [notifyAdded]);

  return (
    <CartToastContext.Provider value={value}>
      {children}
      {visible ? (
        <div
          role="status"
          className="pointer-events-none fixed bottom-6 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--foreground)] shadow-lg"
        >
          <ShoppingBag className="h-4 w-4 text-[var(--accent)]" aria-hidden />
          <span>{sfString(lang, 'addedProductToCart', { name: label })}</span>
        </div>
      ) : null}
    </CartToastContext.Provider>
  );
}

export function useCartToast() {
  const ctx = useContext(CartToastContext);
  if (!ctx) {
    return { notifyAdded: () => {} };
  }
  return ctx;
}