'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { CartLine, StoreCart } from '@/lib/store/cart-types';
import { cartFetch } from '@/lib/store/cart-client';

type CartContextValue = {
  cart: StoreCart;
  loading: boolean;
  refresh: () => Promise<void>;
  addLine: (line: Omit<CartLine, 'quantity'> & { quantity?: number }) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeLine: (productId: string) => Promise<void>;
  clear: () => Promise<void>;
  itemCount: number;
};

const CartContext = createContext<CartContextValue | null>(null);

const emptyCart: StoreCart = {
  lines: [],
  subtotal: '0.00',
  shipping: '0.00',
  total: '0.00',
  currency: 'ZAR',
};

export function CartProvider({
  children,
  cartEnabled = false,
}: {
  children: ReactNode;
  cartEnabled?: boolean;
}) {
  const [cart, setCart] = useState<StoreCart>(emptyCart);
  const [loading, setLoading] = useState(cartEnabled);

  const refresh = useCallback(async () => {
    if (!cartEnabled) {
      setCart(emptyCart);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await cartFetch('/api/store/cart');
      const data = await res.json();
      if (res.ok) setCart(data.cart);
      else setCart(emptyCart);
    } catch {
      setCart(emptyCart);
    } finally {
      setLoading(false);
    }
  }, [cartEnabled]);

  useEffect(() => {
    if (!cartEnabled) {
      setCart(emptyCart);
      setLoading(false);
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load cart on mount
    void refresh();
  }, [refresh, cartEnabled]);

  const addLine = useCallback(
    async (line: Omit<CartLine, 'quantity'> & { quantity?: number }) => {
      if (!cartEnabled) throw new Error('Cart is not enabled on this site');
      const res = await cartFetch('/api/store/cart/items', {
        method: 'POST',
        body: JSON.stringify({ product_id: line.productId, quantity: line.quantity ?? 1 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Cart update failed');
      setCart(data.cart);
      await refresh();
    },
    [cartEnabled, refresh]
  );

  const updateQuantity = useCallback(async (productId: string, quantity: number) => {
    if (!cartEnabled) return;
    const res = await cartFetch(`/api/store/cart/items/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Cart update failed');
    setCart(data.cart);
  }, [cartEnabled]);

  const removeLine = useCallback(async (productId: string) => {
    if (!cartEnabled) return;
    const res = await cartFetch(`/api/store/cart/items/${productId}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Cart update failed');
    setCart(data.cart);
  }, [cartEnabled]);

  const clear = useCallback(async () => {
    if (!cartEnabled) return;
    const res = await cartFetch('/api/store/cart', { method: 'DELETE' });
    const data = await res.json();
    if (res.ok) setCart(data.cart);
    else setCart(emptyCart);
  }, [cartEnabled]);

  const itemCount = useMemo(
    () => cart.lines.reduce((n, l) => n + l.quantity, 0),
    [cart.lines]
  );

  const value = useMemo(
    () => ({
      cart,
      loading,
      refresh,
      addLine,
      updateQuantity,
      removeLine,
      clear,
      itemCount,
    }),
    [cart, loading, refresh, addLine, updateQuantity, removeLine, clear, itemCount]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}