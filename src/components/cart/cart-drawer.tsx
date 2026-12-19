'use client';

import Link from 'next/link';
import { Minus, Plus, ShoppingCart, Trash2, X } from 'lucide-react';
import { useCart } from './cart-provider';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';
import { sfString } from '@/lib/i18n/storefront-ui';
import { useStorefrontLang } from '@/lib/i18n/storefront-lang-context';

export function CartDrawer({
  open,
  onClose,
  brandColor,
}: {
  open: boolean;
  onClose: () => void;
  brandColor: string;
}) {
  const lang = useStorefrontLang();
  const { cart, updateQuantity, removeLine, itemCount } = useCart();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-label={sfString(lang, 'closeCartAria')}
      />
      <aside className="relative flex h-full w-full max-w-md flex-col bg-[var(--surface)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <div className="flex items-center gap-2 font-semibold text-[var(--foreground)]">
            <ShoppingCart className="h-5 w-5" />
            {sfString(lang, 'cartDrawerTitle')} ({itemCount})
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-[var(--accent-soft)]"
            aria-label={sfString(lang, 'closeAria')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {cart.lines.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">{sfString(lang, 'cartEmpty')}</p>
          ) : (
            cart.lines.map((line) => (
              <div key={line.productId} className="flex gap-3 rounded-xl border border-[var(--border)] p-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/shop/${line.slug}`}
                    onClick={onClose}
                    className="font-medium text-[var(--foreground)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                  >
                    {line.name}
                  </Link>
                  <p className="text-sm" style={{ color: brandColor }}>
                    {formatCurrency(line.price)}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      className="flex h-11 w-11 items-center justify-center rounded border border-[var(--border)]"
                      onClick={() => void updateQuantity(line.productId, line.quantity - 1)}
                      aria-label={sfString(lang, 'decreaseAria')}
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="text-sm w-6 text-center">{line.quantity}</span>
                    <button
                      type="button"
                      className="flex h-11 w-11 items-center justify-center rounded border border-[var(--border)]"
                      onClick={() => void updateQuantity(line.productId, line.quantity + 1)}
                      aria-label={sfString(lang, 'increaseAria')}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className="ml-auto text-[var(--muted)] hover:text-red-600"
                      onClick={() => void removeLine(line.productId)}
                      aria-label={sfString(lang, 'removeAria')}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
        <div className="border-t border-[var(--border)] p-4 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-[var(--muted)]">{sfString(lang, 'subtotal')}</span>
            <span className="font-medium">{formatCurrency(cart.subtotal)}</span>
          </div>
          <Link href="/checkout" onClick={onClose}>
            <Button className="w-full" style={{ backgroundColor: brandColor }} disabled={!cart.lines.length}>
              {sfString(lang, 'checkoutButton')}
            </Button>
          </Link>
        </div>
      </aside>
    </div>
  );
}

export function CartButton({
  brandColor,
  itemCount,
  onOpen,
}: {
  brandColor: string;
  itemCount: number;
  onOpen: () => void;
}) {
  const lang = useStorefrontLang();
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={
        itemCount > 0
          ? sfString(lang, 'openCartWithCountAria', { count: itemCount })
          : sfString(lang, 'openCartAria')
      }
      className="relative rounded-lg border border-[var(--border)] bg-[var(--accent-soft)] px-3 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
    >
      <ShoppingCart className="h-5 w-5" style={{ color: brandColor }} />
      {itemCount > 0 && (
        <span
          className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-bold text-[var(--surface)]"
          style={{ backgroundColor: brandColor }}
        >
          {itemCount}
        </span>
      )}
    </button>
  );
}